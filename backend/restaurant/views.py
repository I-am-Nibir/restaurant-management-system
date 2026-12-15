from decimal import Decimal
from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Profile, Category, FoodItem, RestaurantTable, CartItem, Order, OrderItem, Bill, user_role
from .permissions import IsAdmin, IsAdminOrReadOnly, IsAdminOrStaff
from .serializers import (RegisterSerializer, UserSerializer, ProfileUpdateSerializer, CategorySerializer,
    FoodItemSerializer, RestaurantTableSerializer, CartItemSerializer, OrderSerializer, BillSerializer)

User = get_user_model()

def auth_payload(user):
    token, _ = Token.objects.get_or_create(user=user)
    return {'token': token.key, 'user': UserSerializer(user).data}

class RegisterView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        return Response(auth_payload(user), status=status.HTTP_201_CREATED)

class LoginView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        username = request.data.get('username', ''); password = request.data.get('password', '')
        user = authenticate(username=username, password=password)
        if not user:
            # Allow login with email as the identifier too.
            candidate = User.objects.filter(email__iexact=username).first()
            if candidate:
                user = authenticate(username=candidate.username, password=password)
        if not user:
            return Response({'detail': 'Invalid username/email or password.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(auth_payload(user))

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'detail': 'Logged out.'})

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request): return Response(UserSerializer(request.user).data)
    def patch(self, request):
        s = ProfileUpdateSerializer(data=request.data, partial=True); s.is_valid(raise_exception=True)
        data = s.validated_data
        for f in ('email', 'first_name', 'last_name'):
            if f in data: setattr(request.user, f, data[f])
        request.user.save()
        profile, _ = Profile.objects.get_or_create(user=request.user)
        for f in ('phone', 'address'):
            if f in data: setattr(profile, f, data[f])
        profile.save()
        return Response(UserSerializer(request.user).data)

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]

class FoodItemViewSet(viewsets.ModelViewSet):
    serializer_class = FoodItemSerializer
    permission_classes = [IsAdminOrReadOnly]
    def get_queryset(self):
        qs = FoodItem.objects.select_related('category').all()
        # Customers/public only see available items; admin sees everything.
        if user_role(self.request.user) != Profile.Role.ADMIN:
            qs = qs.filter(is_available=True)
        search = self.request.query_params.get('search')
        if search: qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        category = self.request.query_params.get('category')
        if category: qs = qs.filter(category_id=category)
        available = self.request.query_params.get('available')
        if available is not None and user_role(self.request.user) == Profile.Role.ADMIN:
            qs = qs.filter(is_available=available.lower() in ('1', 'true', 'yes'))
        return qs

class RestaurantTableViewSet(viewsets.ModelViewSet):
    queryset = RestaurantTable.objects.all()
    serializer_class = RestaurantTableSerializer
    permission_classes = [IsAdminOrReadOnly]

class CartView(APIView):
    permission_classes = [IsAuthenticated]
    def _payload(self, user):
        items = CartItem.objects.filter(user=user).select_related('food')
        total = sum((i.subtotal for i in items), Decimal('0.00'))
        return {'items': CartItemSerializer(items, many=True).data,
                'subtotal': str(total), 'total': str(total),
                'item_count': sum(i.quantity for i in items)}
    def get(self, request): return Response(self._payload(request.user))
    def post(self, request):
        food = get_object_or_404(FoodItem, pk=request.data.get('food'))
        try: quantity = int(request.data.get('quantity', 1))
        except (TypeError, ValueError): return Response({'detail': 'Quantity must be a number.'}, status=400)
        if quantity < 1: return Response({'detail': 'Quantity must be greater than zero.'}, status=400)
        if not food.is_available: return Response({'detail': 'This food item is not available.'}, status=400)
        item, created = CartItem.objects.get_or_create(user=request.user, food=food, defaults={'quantity': quantity})
        if not created:
            item.quantity += quantity; item.save(update_fields=['quantity'])
        return Response(self._payload(request.user), status=status.HTTP_201_CREATED)
    def delete(self, request):
        CartItem.objects.filter(user=request.user).delete()
        return Response(self._payload(request.user))

class CartItemDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def patch(self, request, pk):
        item = get_object_or_404(CartItem, pk=pk, user=request.user)
        try: quantity = int(request.data.get('quantity'))
        except (TypeError, ValueError): return Response({'detail': 'Quantity must be a number.'}, status=400)
        if quantity < 1: return Response({'detail': 'Quantity must be greater than zero. Remove the item instead.'}, status=400)
        item.quantity = quantity; item.save(update_fields=['quantity'])
        return Response(CartItemSerializer(item).data)
    def delete(self, request, pk):
        get_object_or_404(CartItem, pk=pk, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

def free_table(order):
    if order.table_id:
        RestaurantTable.objects.filter(pk=order.table_id).update(status=RestaurantTable.Status.AVAILABLE)

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'head', 'options']
    def get_queryset(self):
        qs = Order.objects.select_related('customer', 'table').prefetch_related('items')
        if user_role(self.request.user) in (Profile.Role.ADMIN, Profile.Role.STAFF):
            status_filter = self.request.query_params.get('status')
            if status_filter: qs = qs.filter(status=status_filter)
            return qs
        return qs.filter(customer=self.request.user)

    def create(self, request, *args, **kwargs):
        """Place an order from the authenticated customer's cart. Prices are
        always recalculated on the backend from current FoodItem prices."""
        table_id = request.data.get('table')
        notes = request.data.get('notes', '')
        with transaction.atomic():
            cart_items = list(CartItem.objects.filter(user=request.user).select_related('food'))
            if not cart_items:
                return Response({'detail': 'Your cart is empty.'}, status=400)
            for item in cart_items:
                if item.quantity < 1:
                    return Response({'detail': 'Quantities must be greater than zero.'}, status=400)
                if not item.food.is_available:
                    return Response({'detail': f'"{item.food.name}" is no longer available.'}, status=400)
            table = None
            if table_id:
                table = get_object_or_404(RestaurantTable, pk=table_id)
            total = sum((i.food.price * i.quantity for i in cart_items), Decimal('0.00'))
            order = Order.objects.create(customer=request.user, table=table, total_amount=total, notes=notes)
            OrderItem.objects.bulk_create([
                OrderItem(order=order, food=i.food, food_name=i.food.name,
                          quantity=i.quantity, unit_price=i.food.price) for i in cart_items])
            Bill.objects.create(order=order, subtotal=total, total=total)
            if table:
                table.status = RestaurantTable.Status.OCCUPIED; table.save(update_fields=['status'])
            CartItem.objects.filter(user=request.user).delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'], url_path='status', permission_classes=[IsAdminOrStaff])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        if new_status not in Order.Status.values:
            return Response({'detail': f'Invalid status. Choose one of: {", ".join(Order.Status.values)}.'}, status=400)
        order.status = new_status; order.save(update_fields=['status', 'updated_at'])
        if new_status in (Order.Status.COMPLETED, Order.Status.CANCELLED):
            free_table(order)
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if user_role(request.user) == Profile.Role.CUSTOMER and order.customer_id != request.user.id:
            return Response({'detail': 'You can only cancel your own orders.'}, status=403)
        if order.status != Order.Status.PENDING:
            return Response({'detail': 'Only pending orders can be cancelled.'}, status=400)
        order.status = Order.Status.CANCELLED; order.save(update_fields=['status', 'updated_at'])
        free_table(order)
        return Response(OrderSerializer(order).data)

class BillViewSet(viewsets.ModelViewSet):
    serializer_class = BillSerializer
    http_method_names = ['get', 'patch', 'post', 'head', 'options']
    def get_permissions(self):
        if self.action in ('update', 'partial_update', 'generate'):
            return [IsAdmin()]
        return [IsAuthenticated()]
    def get_queryset(self):
        qs = Bill.objects.select_related('order', 'order__customer').prefetch_related('order__items')
        if user_role(self.request.user) in (Profile.Role.ADMIN, Profile.Role.STAFF):
            return qs
        return qs.filter(order__customer=self.request.user)
    @action(detail=False, methods=['post'], url_path='generate', permission_classes=[IsAdmin])
    def generate(self, request):
        order = get_object_or_404(Order, pk=request.data.get('order'))
        bill, _ = Bill.objects.get_or_create(order=order, defaults={'subtotal': order.total_amount, 'total': order.total_amount})
        return Response(BillSerializer(bill).data, status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([IsAdmin])
def dashboard(request):
    today = timezone.localdate()
    completed = Order.objects.filter(status=Order.Status.COMPLETED)
    recent = Order.objects.select_related('customer', 'table').prefetch_related('items')[:10]
    return Response({
        'total_foods': FoodItem.objects.count(),
        'total_categories': Category.objects.count(),
        'total_customers': User.objects.filter(profile__role=Profile.Role.CUSTOMER).count(),
        'total_orders': Order.objects.count(),
        'todays_orders': Order.objects.filter(created_at__date=today).count(),
        # Cancelled orders are never counted as sales.
        'total_sales': str(completed.aggregate(s=Sum('total_amount'))['s'] or Decimal('0.00')),
        'orders_by_status': {row['status']: row['n'] for row in Order.objects.values('status').annotate(n=Count('id'))},
        'recent_orders': OrderSerializer(recent, many=True).data,
    })

@api_view(['GET'])
@permission_classes([IsAdmin])
def customers(request):
    qs = User.objects.filter(profile__role=Profile.Role.CUSTOMER).annotate(order_count=Count('orders'))
    data = UserSerializer(qs, many=True).data
    for row, user in zip(data, qs): row['order_count'] = user.order_count
    return Response(data)
