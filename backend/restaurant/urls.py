from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register('categories', views.CategoryViewSet, basename='category')
router.register('foods', views.FoodItemViewSet, basename='food')
router.register('tables', views.RestaurantTableViewSet, basename='table')
router.register('orders', views.OrderViewSet, basename='order')
router.register('bills', views.BillViewSet, basename='bill')

urlpatterns = [
    path('register/', views.RegisterView.as_view()),
    path('login/', views.LoginView.as_view()),
    path('logout/', views.LogoutView.as_view()),
    path('profile/', views.ProfileView.as_view()),
    path('cart/', views.CartView.as_view()),
    path('cart/items/<int:pk>/', views.CartItemDetailView.as_view()),
    path('dashboard/', views.dashboard),
    path('customers/', views.customers),
    path('', include(router.urls)),
]
