from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=25, blank=True, null=True)

    REQUIRED_FIELDS = ['email']

    def __str__(self):
        return self.email or self.username
