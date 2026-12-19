from django.contrib import admin
from .models import Address, User, UserProfile

admin.site.register(User)
admin.site.register(UserProfile)
admin.site.register(Address)
