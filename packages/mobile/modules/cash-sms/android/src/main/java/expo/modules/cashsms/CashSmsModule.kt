package expo.modules.cashsms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import android.telephony.SubscriptionManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.Locale

private object SmsQueue {
  private const val ttl = 7 * 24 * 3600 * 1000L
  private fun prefs(context: Context) = context.getSharedPreferences("cash_sms", Context.MODE_PRIVATE)
  @Synchronized fun configure(context: Context, scope: String, senders: List<String>) {
    check(prefs(context).edit().putString("scope", scope).putStringSet("senders", senders.toSet()).commit())
  }
  @Synchronized fun scopeFor(context: Context, sender: String): String? = prefs(context).let { if (it.getStringSet("senders", emptySet())!!.contains(sender)) it.getString("scope", null) else null }
  private fun queue(context: Context, scope: String): List<JSONObject> {
    val array = JSONArray(prefs(context).getString("queue:$scope", "[]"))
    return (0 until array.length()).map { array.getJSONObject(it) }.filter { System.currentTimeMillis() - it.getLong("received") <= ttl }
  }
  @Synchronized fun enqueue(context: Context, scope: String, item: JSONObject) {
    val items = queue(context, scope)
    if (items.any { it.getString("id") == item.getString("id") }) return
    if (items.size >= 500) {
      prefs(context).edit().putBoolean("overflow:$scope", true).commit()
      return
    }
    prefs(context).edit().putString("queue:$scope", JSONArray(items + item).toString()).commit()
  }
  @Synchronized fun pending(context: Context, scope: String): String {
    val items = JSONArray(queue(context, scope))
    prefs(context).edit().putString("queue:$scope", items.toString()).commit()
    return JSONObject().put("items", items).put("overflow", prefs(context).getBoolean("overflow:$scope", false)).toString()
  }
  @Synchronized fun ack(context: Context, scope: String, ids: List<String>, clearOverflow: Boolean) {
    val values = JSONArray(queue(context, scope).filter { it.getString("id") !in ids })
    val edit = prefs(context).edit().putString("queue:$scope", values.toString())
    if (clearOverflow) edit.putBoolean("overflow:$scope", false)
    check(edit.commit())
  }
}

class CashSmsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    val parts = runCatching { Telephony.Sms.Intents.getMessagesFromIntent(intent) }.getOrNull() ?: return
    val first = parts.firstOrNull() ?: return
    val sender = first.originatingAddress?.trim()?.uppercase(Locale.ROOT) ?: return
    val scope = SmsQueue.scopeFor(context, sender) ?: return
    if (parts.any { it.originatingAddress != first.originatingAddress }) return
    val body = parts.joinToString("") { it.messageBody ?: "" }
    if (body.isBlank() || body.length > 4000) return
    val subscription = listOf("android.telephony.extra.SUBSCRIPTION_INDEX", "subscription")
      .map { intent.getIntExtra(it, -1) }.firstOrNull { it >= 0 }
    val time = System.currentTimeMillis()
    val digest = MessageDigest.getInstance("SHA-256").digest("$sender|${first.timestampMillis}|$subscription|$body".toByteArray())
    val id = digest.joinToString("") { "%02x".format(it.toInt() and 255) }
    SmsQueue.enqueue(context, scope, JSONObject().put("id", id).put("sender", sender).put("body", body)
      .put("received", time).put("subscription", subscription ?: JSONObject.NULL))
  }
}

class CashSmsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CashSms")
    AsyncFunction("configure") { scope: String, senders: List<String> ->
      SmsQueue.configure(requireNotNull(appContext.reactContext), scope, senders)
    }
    AsyncFunction("pending") { scope: String -> SmsQueue.pending(requireNotNull(appContext.reactContext), scope) }
    AsyncFunction("ack") { scope: String, ids: List<String>, clearOverflow: Boolean ->
      SmsQueue.ack(requireNotNull(appContext.reactContext), scope, ids, clearOverflow)
    }
    AsyncFunction("subscriptions") {
      val context = requireNotNull(appContext.reactContext)
      val manager = context.getSystemService(SubscriptionManager::class.java)
      runCatching { manager?.activeSubscriptionInfoList.orEmpty().map {
        mapOf("id" to it.subscriptionId, "slot" to it.simSlotIndex)
      } }.getOrDefault(emptyList())
    }
  }
}
