package com.mymoney.paymentnotifications

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import java.io.IOException

// Segun el telefono, el aviso de un pago lo publica la app Wallet o los Servicios de Google Play.
private val WALLET_PACKAGES = setOf("com.google.android.apps.walletnfcrel", "com.google.android.gms")

class PaymentListenerService : NotificationListenerService() {
  // El sistema entrega aqui los avisos de todas las apps: lo que no sea de Wallet y con un importe no se guarda.
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (sbn.packageName !in WALLET_PACKAGES) return
    val notification = sbn.notification
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

    val extras = notification.extras
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val text = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: extras.getCharSequence(Notification.EXTRA_TEXT))
      ?.toString().orEmpty()
    if (listOf(title, text).none { "€" in it || "EUR" in it }) return

    try {
      PaymentStore.add(applicationContext, title, text, sbn.postTime)
    } catch (error: IOException) {
      Log.w("MyMoney", "No se pudo guardar un pago detectado", error)
    }
  }
}
