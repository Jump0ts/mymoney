package com.mymoney.paymentnotifications

import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.util.UUID

private const val MAX_PENDING = 50
private const val REPOST_MS = 60_000L

// Avisos de pago que esperan a que se abra la app. En noBackupFilesDir: Android no los copia a la nube.
internal object PaymentStore {
  private fun file(context: Context) = File(context.noBackupFilesDir, "detected-payments.json")

  @Synchronized
  fun all(context: Context): List<JSONObject> = try {
    val saved = JSONArray(file(context).readText())
    List(saved.length()) { saved.getJSONObject(it) }
  } catch (_: IOException) {
    emptyList()
  } catch (_: JSONException) {
    emptyList()
  }

  @Synchronized
  fun add(context: Context, title: String, text: String, postedAt: Long) {
    val pending = all(context)
    // Wallet puede volver a publicar el mismo aviso al actualizarlo.
    val isRepost = pending.any {
      it.getString("title") == title && it.getString("text") == text && postedAt - it.getLong("postedAt") < REPOST_MS
    }
    if (isRepost) return
    val payment = JSONObject()
      .put("id", UUID.randomUUID().toString())
      .put("title", title)
      .put("text", text)
      .put("postedAt", postedAt)
    save(context, (pending + payment).takeLast(MAX_PENDING))
  }

  @Synchronized
  fun remove(context: Context, id: String) = save(context, all(context).filter { it.getString("id") != id })

  @Synchronized
  fun clear(context: Context) = save(context, emptyList())

  private fun save(context: Context, payments: List<JSONObject>) = file(context).writeText(JSONArray(payments).toString())
}
