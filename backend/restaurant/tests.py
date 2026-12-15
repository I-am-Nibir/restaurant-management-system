from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from .models import Profile, Category, FoodItem, RestaurantTable, Order, Bill

User = get_user_model()

def make_user(username, role):
    user = User.objects.create_user(username=username, email=f'{username}@test.local', password='TestPass@123')
    Profile.objects.update_or_create(user=user, defaults={'role': role})
    return user

class RestaurantAPITests(APITestCase):
    def setUp(self):
        self.admin = make_user('admin1', Profile.Role.ADMIN)
        self.customer = make_user('customer1', Profile.Role.CUSTOMER)
        self.other = make_user('customer2', Profile.Role.CUSTOMER)
        self.category = Category.objects.create(name='Pizza')
        self.food = FoodItem.objects.create(name='Margherita', category=self.category, price=Decimal('450.00'))
        self.unavailable = FoodItem.objects.create(name='Sold Out Soup', category=self.category,
                                                   price=Decimal('200.00'), is_available=False)
        self.table = RestaurantTable.objects.create(number=1, capacity=4)

    def test_register_and_login(self):
        r = self.client.post('/api/register/', {'username': 'newuser', 'email': 'new@test.local',
                                                'password': 'StrongPass@123'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data['user']['role'], 'customer')
        self.assertIn('token', r.data)
        r = self.client.post('/api/login/', {'username': 'newuser', 'password': 'StrongPass@123'}, format='json')
        self.assertEqual(r.status_code, 200)
        r = self.client.post('/api/login/', {'username': 'newuser', 'password': 'wrong'}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_customer_cannot_create_category_but_admin_can(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/categories/', {'name': 'Drinks'}, format='json')
        self.assertEqual(r.status_code, 403)
        self.client.force_authenticate(self.admin)
        r = self.client.post('/api/categories/', {'name': 'Drinks'}, format='json')
        self.assertEqual(r.status_code, 201)

    def test_public_menu_hides_unavailable_and_supports_search_filter(self):
        r = self.client.get('/api/foods/')
        names = [f['name'] for f in r.data]
        self.assertIn('Margherita', names); self.assertNotIn('Sold Out Soup', names)
        r = self.client.get('/api/foods/?search=margh')
        self.assertEqual(len(r.data), 1)
        r = self.client.get(f'/api/foods/?category={self.category.id}')
        self.assertEqual(len(r.data), 1)

    def test_cart_total_calculated_on_backend(self):
        self.client.force_authenticate(self.customer)
        # A bogus frontend price must be ignored.
        r = self.client.post('/api/cart/', {'food': self.food.id, 'quantity': 2, 'price': '1.00'}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Decimal(r.data['total']), Decimal('900.00'))
        item_id = r.data['items'][0]['id']
        r = self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 3}, format='json')
        self.assertEqual(Decimal(r.data['subtotal']), Decimal('1350.00'))
        r = self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 0}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_unavailable_food_cannot_be_added_to_cart(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/cart/', {'food': self.unavailable.id, 'quantity': 1}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_empty_cart_order_rejected(self):
        self.client.force_authenticate(self.customer)
        r = self.client.post('/api/orders/', {}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_order_from_cart_occupies_table_and_generates_bill(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/', {'food': self.food.id, 'quantity': 2}, format='json')
        r = self.client.post('/api/orders/', {'table': self.table.id}, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Decimal(r.data['total_amount']), Decimal('900.00'))
        self.assertEqual(r.data['items'][0]['unit_price'], '450.00')
        self.table.refresh_from_db(); self.assertEqual(self.table.status, 'occupied')
        bill = Bill.objects.get(order_id=r.data['id'])
        self.assertEqual(bill.total, Decimal('900.00')); self.assertEqual(bill.payment_status, 'pending')
        # Cart is cleared after ordering.
        r2 = self.client.get('/api/cart/'); self.assertEqual(r2.data['items'], [])

    def test_customer_sees_only_own_orders_and_cannot_change_status(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/', {'food': self.food.id, 'quantity': 1}, format='json')
        order_id = self.client.post('/api/orders/', {}, format='json').data['id']
        r = self.client.patch(f'/api/orders/{order_id}/status/', {'status': 'completed'}, format='json')
        self.assertEqual(r.status_code, 403)
        self.client.force_authenticate(self.other)
        r = self.client.get('/api/orders/')
        self.assertEqual(r.data, [])
        r = self.client.get(f'/api/orders/{order_id}/')
        self.assertEqual(r.status_code, 404)

    def test_admin_status_flow_frees_table_and_dashboard_excludes_cancelled(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/', {'food': self.food.id, 'quantity': 1}, format='json')
        order_id = self.client.post('/api/orders/', {'table': self.table.id}, format='json').data['id']
        self.client.force_authenticate(self.admin)
        for s in ('confirmed', 'preparing', 'ready', 'completed'):
            r = self.client.patch(f'/api/orders/{order_id}/status/', {'status': s}, format='json')
            self.assertEqual(r.status_code, 200); self.assertEqual(r.data['status'], s)
        self.table.refresh_from_db(); self.assertEqual(self.table.status, 'available')
        # Mark bill paid.
        bill = Bill.objects.get(order_id=order_id)
        r = self.client.patch(f'/api/bills/{bill.id}/', {'payment_method': 'card', 'payment_status': 'paid'}, format='json')
        self.assertEqual(r.status_code, 200); self.assertEqual(r.data['payment_status'], 'paid')
        r = self.client.get('/api/dashboard/')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(Decimal(r.data['total_sales']), Decimal('450.00'))
        self.assertEqual(r.data['total_orders'], 1)

    def test_customer_can_cancel_own_pending_order(self):
        self.client.force_authenticate(self.customer)
        self.client.post('/api/cart/', {'food': self.food.id, 'quantity': 1}, format='json')
        order_id = self.client.post('/api/orders/', {'table': self.table.id}, format='json').data['id']
        r = self.client.post(f'/api/orders/{order_id}/cancel/', {}, format='json')
        self.assertEqual(r.status_code, 200); self.assertEqual(r.data['status'], 'cancelled')
        self.table.refresh_from_db(); self.assertEqual(self.table.status, 'available')
        # Cancelled order is not a sale.
        self.client.force_authenticate(self.admin)
        r = self.client.get('/api/dashboard/')
        self.assertEqual(Decimal(r.data['total_sales']), Decimal('0.00'))
