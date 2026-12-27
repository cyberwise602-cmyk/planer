package app.my2027.planner;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import java.time.*;
import org.json.*;

public final class DiaryReceiver extends AppWidgetProvider {
    static final String ALARM = "app.my2027.planner.ALARM";
    static boolean visible;

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences("diary", Context.MODE_PRIVATE);
    }

    static void update(Context c, String json) {
        try {
            JSONObject state = new JSONObject(json);
            store(c).edit().putString("state", state.toString()).apply();
            refresh(c, state, false);
        } catch (JSONException ignored) {}
    }

    @Override public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        try {
            refresh(c, new JSONObject(store(c).getString("state", "{}")), true);
        } catch (JSONException ignored) {}
    }

    private static void refresh(Context c, JSONObject state, boolean deliver) {
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, PlannerActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        ZoneId zone;
        try { zone = ZoneId.of(state.optString("zone")); }
        catch (DateTimeException e) { zone = ZoneId.systemDefault(); }
        String date = LocalDate.now(zone).toString();
        JSONObject tasks = state.optJSONObject("tasks");
        RemoteViews view = new RemoteViews(c.getPackageName(), R.layout.diary);
        view.setTextViewText(R.id.today, tasks == null ? "فعّلي عرض المهام من إعدادات المفكّرة" :
            tasks.optString(date, "يوم هادئ ♡"));
        view.setOnClickPendingIntent(R.id.paper, open);
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, DiaryReceiver.class), view);

        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(c, 1, new Intent(c, DiaryReceiver.class)
            .setAction(ALARM), PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(alarm);
        JSONArray list = state.optJSONArray("alarms");
        if (list == null || list.length() == 0) return;
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        long now = System.currentTimeMillis();
        long next = Long.MAX_VALUE;
        long last = store(c).getLong("last", 0);
        for (int i = 0; i < list.length(); i++) {
            JSONObject item = list.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at");
            if (at > now) { next = Math.min(next, at); continue; }
            if (!deliver || visible || at <= last || now - at > 3600000 || !manager.areNotificationsEnabled()) continue;
            boolean sound = item.optBoolean("sound");
            String channel = sound ? "diary" : "quiet";
            manager.createNotificationChannel(new NotificationChannel(channel, sound ? "التذكيرات" : "تذكيرات صامتة",
                sound ? NotificationManager.IMPORTANCE_DEFAULT : NotificationManager.IMPORTANCE_LOW));
            Notification notification = new Notification.Builder(c,channel)
                .setContentTitle(item.optString("title")).setContentText(item.optString("body"))
                .setSmallIcon(android.R.drawable.ic_popup_reminder).setContentIntent(open)
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build();
            manager.notify(i, notification);
        }
        if (deliver) store(c).edit().putLong("last",now).apply();
        if (next != Long.MAX_VALUE) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, alarm);
    }
}
