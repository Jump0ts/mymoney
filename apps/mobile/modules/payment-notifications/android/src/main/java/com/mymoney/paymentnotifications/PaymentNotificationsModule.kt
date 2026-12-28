package com.mymoney.paymentnotifications

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PaymentNotificationsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("PaymentNotifications")

    // El permiso solo lo da el usuario desde los ajustes de Android; aqui solo se consulta.
    Function("isEnabled") {
      val granted = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners").orEmpty()
      val service = ComponentName(context, PaymentListenerService::class.java)
      granted.split(":").any { ComponentName.unflattenFromString(it) == service }
    }

    Function("openSettings") {
      context.startActivity(
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }

    Function("getPending") {
      PaymentStore.all(context).map {
        mapOf(
          "id" to it.getString("id"),
          "title" to it.getString("title"),
          "text" to it.getString("text"),
          "postedAt" to it.getLong("postedAt").toDouble()
        )
      }
    }

    Function("remove") { id: String -> PaymentStore.remove(context, id) }

    Function("clear") { PaymentStore.clear(context) }
  }
}
