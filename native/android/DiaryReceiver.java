package app.my2027.planner;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import java.time.*;
import org.json.*;

public final class DiaryReceiver extends AppWidgetProvider {
    static final String ALARM = "app.my2027.planner.ALARM";
    static final String ADHAN = "app.my2027.planner.ADHAN";
    static boolean visible;

    static boolean exactAllowed(Context c) {
        return android.os.Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static PendingIntent openApp(Context c) {
        return PendingIntent.getActivity(c, 0, new Intent(c, PlannerActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
    }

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
        if (AdhanService.STOP.equals(intent.getAction())) {
            c.stopService(new Intent(c, AdhanService.class));
            return;
        }
        super.onReceive(c, intent);
        check(c, ALARM.equals(intent.getAction()) || ADHAN.equals(intent.getAction()));
    }

    static void check(Context c, boolean deliver) {
        try {
            refresh(c, new JSONObject(store(c).getString("state", "{}")), deliver);
        } catch (JSONException ignored) {}
    }

    private static void refresh(Context c, JSONObject state, boolean deliver) {
        PendingIntent open = openApp(c);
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

        JSONArray list = state.optJSONArray("alarms");
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        long now = System.currentTimeMillis();
        long next = Long.MAX_VALUE, nextCall = Long.MAX_VALUE;
        long last = store(c).getLong("last", 0);
        long lastAutomatic = store(c).getLong("lastAutomatic", 0);
        for (int i = 0; list != null && i < list.length(); i++) {
            JSONObject item = list.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at");
            boolean prayer = "adhan".equals(item.optString("source"));
            boolean water = "water".equals(item.optString("source"));
            if (at > now) {
                if (prayer) nextCall = Math.min(nextCall, at);
                else next = Math.min(next, at);
                continue;
            }
            // Both the foreground timer and the OS alarm can arrive first.
            if (prayer || water) {
                if (at <= lastAutomatic || now - at >= (prayer ? 60000 : 600000) || (!visible && !deliver)) continue;
                lastAutomatic = at;
            } else if (!deliver || visible || at <= last || now - at > 3600000) continue;
            if (!manager.areNotificationsEnabled()) continue;
            if (prayer) {
                try {
                    c.startForegroundService(new Intent(c, AdhanService.class)
                        .putExtra("title", item.optString("title")).putExtra("body", item.optString("body")));
                    continue;
                } catch (IllegalStateException | SecurityException denied) {
                    // An inexact alarm may lack permission to start background playback.
                }
            }
            if (water) {
                notifyWater(c, state.optBoolean("hidden"), false);
                continue;
            }
            boolean sound = item.optBoolean("sound");
            String channel = sound ? "diary" : "quiet";
            String name = sound ? "التذكيرات" : "تذكيرات صامتة";
            manager.createNotificationChannel(new NotificationChannel(channel, name,
                sound ? NotificationManager.IMPORTANCE_DEFAULT : NotificationManager.IMPORTANCE_LOW));
            Notification notification = new Notification.Builder(c, channel)
                .setContentTitle(item.optString("title")).setContentText(item.optString("body"))
                .setSmallIcon(android.R.drawable.ic_popup_reminder).setContentIntent(open)
                .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build();
            manager.notify(i, notification);
        }
        SharedPreferences.Editor editor = store(c).edit().putLong("lastAutomatic", lastAutomatic);
        if (deliver) editor.putLong("last", now);
        editor.apply();
        schedule(c, ALARM, next);
        schedule(c, ADHAN, nextCall);
    }

    static void notifyWater(Context c, boolean hidden, boolean test) {
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return;
        manager.createNotificationChannel(new NotificationChannel("water", "شرب الماء", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent target = hidden ? openApp(c) : PendingIntent.getActivity(c, 2, new Intent(c, PlannerActivity.class)
            .putExtra("water", true).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(c, "water")
            .setContentTitle(hidden ? "MY 2027" : test ? "تجربة تذكير الماء" : "تذكير بشرب الماء")
            .setContentText(hidden ? "لديكِ تذكير جديد." : "خذي استراحة لشرب الماء وسجّلي كوبكِ.")
            .setSmallIcon(android.R.drawable.ic_popup_reminder).setContentIntent(target)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true)
            .setTimeoutAfter(test ? 30000 : 1800000).build();
        manager.notify(test ? 2027003 : 2027002, notification);
    }

    private static void schedule(Context c, String action, long at) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(c, 1, new Intent(c, DiaryReceiver.class)
            .setAction(action), PendingIntent.FLAG_IMMUTABLE);
        if (at == Long.MAX_VALUE) {
            alarms.cancel(alarm);
            return;
        }
        if (ADHAN.equals(action) && exactAllowed(c)) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
                return;
            } catch (SecurityException ignored) { /* Permission revoked while scheduling. */ }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
    }
}
