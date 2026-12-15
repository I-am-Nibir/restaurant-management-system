"""Seed local demo data. Demo passwords are for LOCAL development only —
never use them in a deployed environment."""
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from restaurant.models import Profile, Category, FoodItem, RestaurantTable

User = get_user_model()
DEMO = [
    ('admin', 'admin@demo.local', 'Admin@12345', Profile.Role.ADMIN, True),
    ('staff', 'staff@demo.local', 'Staff@12345', Profile.Role.STAFF, False),
    ('customer', 'customer@demo.local', 'Customer@12345', Profile.Role.CUSTOMER, False),
]
MENU = {
    'Pizza': [('Margherita Pizza', 'Tomato, mozzarella and basil.', '450.00'),
              ('Chicken BBQ Pizza', 'Grilled chicken, BBQ sauce, onions.', '650.00')],
    'Burger': [('Classic Beef Burger', 'Beef patty, cheddar, house sauce.', '320.00'),
               ('Crispy Chicken Burger', 'Fried chicken fillet with mayo.', '280.00')],
    'Rice and Meals': [('Chicken Biryani', 'Fragrant rice with chicken and spices.', '350.00'),
                       ('Beef Tehari', 'Old Dhaka style tehari.', '380.00')],
    'Drinks': [('Fresh Lemonade', 'Chilled lemonade with mint.', '120.00'),
               ('Cold Coffee', 'Blended iced coffee.', '180.00')],
    'Desserts': [('Chocolate Brownie', 'Warm brownie with chocolate sauce.', '200.00'),
                 ('Vanilla Ice Cream', 'Two scoops of vanilla ice cream.', '150.00')],
}

class Command(BaseCommand):
    help = 'Create demo users, categories, foods and tables (local development only).'
    def handle(self, *args, **options):
        for username, email, password, role, is_staff in DEMO:
            user, created = User.objects.get_or_create(username=username, defaults={'email': email})
            user.email = email; user.is_staff = is_staff
            if role == Profile.Role.ADMIN: user.is_superuser = True
            user.set_password(password); user.save()
            Profile.objects.update_or_create(user=user, defaults={'role': role})
            self.stdout.write(f'{"Created" if created else "Updated"} demo user: {username} ({role})')
        for cat_name, foods in MENU.items():
            category, _ = Category.objects.get_or_create(name=cat_name)
            for name, desc, price in foods:
                FoodItem.objects.update_or_create(name=name, defaults={
                    'description': desc, 'category': category,
                    'price': Decimal(price), 'is_available': True})
        for number, capacity in [(1, 2), (2, 4), (3, 4), (4, 6), (5, 8)]:
            RestaurantTable.objects.get_or_create(number=number, defaults={'capacity': capacity})
        self.stdout.write(self.style.SUCCESS('Demo data seeded. Local-only passwords are documented in README.md.'))
