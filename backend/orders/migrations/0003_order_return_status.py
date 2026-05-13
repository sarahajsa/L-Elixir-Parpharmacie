from django.db import migrations, models


def backfill_return_status(apps, schema_editor):
    Order = apps.get_model('orders', 'Order')
    Order.objects.filter(return_requested=True).update(return_status='requested')


class Migration(migrations.Migration):

    dependencies = [
        ('orders', '0002_order_driver_phone_order_estimated_delivery_at_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='order',
            name='return_status',
            field=models.CharField(
                choices=[
                    ('none', 'Aucun'),
                    ('requested', 'Retour demandé'),
                    ('received', 'Retour réceptionné (stock)'),
                ],
                default='none',
                max_length=20,
            ),
        ),
        migrations.RunPython(backfill_return_status, migrations.RunPython.noop),
    ]
