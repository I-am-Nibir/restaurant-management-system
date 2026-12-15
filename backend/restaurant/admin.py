from django.contrib import admin
from .models import Profile, Category, FoodItem, RestaurantTable, CartItem, Order, OrderItem, Bill

admin.site.register(Profile)
admin.site.register(Category)
admin.site.register(FoodItem)
admin.site.register(RestaurantTable)
admin.site.register(CartItem)
class OrderItemInline(admin.TabularInline): model = OrderItem; extra = 0
@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['id', 'customer', 'status', 'total_amount', 'created_at']
    list_filter = ['status']; inlines = [OrderItemInline]
admin.site.register(Bill)
