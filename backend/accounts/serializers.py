from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Accepte l'email comme identifiant à la place du username Django."""

    def validate(self, attrs):
        login_value = (attrs.get('username') or '').strip()
        user = User.objects.filter(email__iexact=login_value).first()
        if user:
            attrs = {**attrs, 'username': user.username}
        return super().validate(attrs)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'phone_number', 'is_staff']
        read_only_fields = ['id', 'is_staff']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'first_name', 'last_name', 'phone_number']

    def create(self, validated_data):
        password = validated_data.pop('password')
        email = validated_data['email']
        validated_data['username'] = validated_data.get('username') or email
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user
