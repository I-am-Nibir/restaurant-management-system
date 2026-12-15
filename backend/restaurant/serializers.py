from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import Profile, Category, FoodItem, RestaurantTable, CartItem, Order, OrderItem, Bill, user_role

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True)
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'password', 'phone', 'address']
    def create(self, validated):
        phone = validated.pop('phone', ''); address = validated.pop('address', '')
        password = validated.pop('password')
        user = User(**validated); user.set_password(password); user.save()
        # Public registration is always a customer; admins are created via seed/superuser/admin.
        Profile.objects.update_or_create(user=user, defaults={'role': Profile.Role.CUSTOMER, 'phone': phone, 'address': address})
        return user

class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'phone', 'address', 'date_joined']
        read_only_fields = ['id', 'username', 'role', 'date_joined']
    def get_role(self, obj): return user_role(obj)
    def get_phone(self, obj): return obj.profile.phone if hasattr(obj, 'profile') else ''
    def get_address(self, obj): return obj.profile.address if hasattr(obj, 'profile') else ''

class ProfileUpdateSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False)
    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)

class CategorySerializer(serializers.ModelSerializer):
    food_count = serializers.IntegerField(source='foods.count', read_only=True)
    class Meta: model = Category; fields = ['id', 'name', 'description', 'food_count', 'created_at']

class FoodItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    class Meta:
        model = FoodItem
        fields = ['id', 'name', 'description', 'image', 'image_url', 'category', 'category_name',
                  'price', 'is_available', 'created_at', 'updated_at']

class RestaurantTableSerializer(serializers.ModelSerializer):
    class Meta: model = RestaurantTable; fields = ['id', 'number', 'capacity', 'status']

class CartItemSerializer(serializers.ModelSerializer):
    food_name = serializers.CharField(source='food.name', read_only=True)
    unit_price = serializers.DecimalField(source='food.price', max_digits=10, decimal_places=2, read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    is_available = serializers.BooleanField(source='food.is_available', read_only=True)
    class Meta:
        model = CartItem
        fields = ['id', 'food', 'food_name', 'unit_price', 'quantity', 'subtotal', 'is_available']
    def validate_quantity(self, value):
        if value < 1: raise serializers.ValidationError('Quantity must be greater than zero.')
        return value

class OrderItemSerializer(serializers.ModelSerializer):
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    class Meta: model = OrderItem; fields = ['id', 'food', 'food_name', 'quantity', 'unit_price', 'subtotal']

class BillSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    customer = serializers.CharField(source='order.customer.username', read_only=True)
    items = OrderItemSerializer(source='order.items', many=True, read_only=True)
    class Meta:
        model = Bill
        fields = ['id', 'order', 'order_number', 'customer', 'items', 'subtotal', 'total',
                  'payment_method', 'payment_status', 'created_at', 'updated_at']
        read_only_fields = ['id', 'order', 'subtotal', 'total', 'created_at', 'updated_at']

class OrderSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(read_only=True)
    customer_username = serializers.CharField(source='customer.username', read_only=True)
    table_number = serializers.IntegerField(source='table.number', read_only=True, default=None)
    items = OrderItemSerializer(many=True, read_only=True)
    bill = BillSerializer(read_only=True)
    class Meta:
        model = Order
        fields = ['id', 'order_number', 'customer', 'customer_username', 'table', 'table_number',
                  'status', 'total_amount', 'notes', 'items', 'bill', 'created_at', 'updated_at']
        read_only_fields = ['id', 'customer', 'status', 'total_amount', 'created_at', 'updated_at']
