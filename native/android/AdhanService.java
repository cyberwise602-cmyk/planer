package app.my2027.planner;

import android.app.*;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.media.*;
import android.os.IBinder;
import android.os.PowerManager;
import java.io.IOException;

public final class AdhanService extends Service {
    static final String STOP = "app.my2027.planner.STOP_ADHAN";
    static volatile boolean playing;
    private MediaPlayer player;
    private AudioFocusRequest focus;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (player != null) return START_NOT_STICKY;
        NotificationChannel channel = new NotificationChannel("adhan", "الأذان", NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(null, null);
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(channel);
        PendingIntent stop = PendingIntent.getBroadcast(this, 0, new Intent(this, DiaryReceiver.class)
            .setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
        String title = intent.getStringExtra("title");
        Notification notification = new Notification.Builder(this, "adhan")
            .setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle(title).setContentText(intent.getStringExtra("body"))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_ALARM)
            .setOngoing(true).setContentIntent(DiaryReceiver.openApp(this)).setDeleteIntent(stop)
            .addAction(new Notification.Action.Builder(null, "إيقاف الأذان", stop).build()).build();
        try {
            startForeground(2027001, notification);
            if (!manager.areNotificationsEnabled() ||
                    manager.getNotificationChannel("adhan").getImportance() == NotificationManager.IMPORTANCE_NONE) {
                stopSelf();
                return START_NOT_STICKY;
            }
            AudioAttributes attributes = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attributes).setOnAudioFocusChangeListener(change -> {
                    if (change < 0) stopSelf();
                }).build();
            if (getSystemService(AudioManager.class).requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
                stopSelf();
                return START_NOT_STICKY;
            }
            player = new MediaPlayer();
            player.setAudioAttributes(attributes);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            try (AssetFileDescriptor file = getAssets().openFd("audio/adhan.mp3")) {
                player.setDataSource(file.getFileDescriptor(), file.getStartOffset(), file.getLength());
            }
            player.setOnCompletionListener(mp -> stopSelf());
            player.setOnErrorListener((mp, what, extra) -> { stopSelf(); return true; });
            player.setOnPreparedListener(MediaPlayer::start);
            playing = true;
            player.prepareAsync();
        } catch (IOException | RuntimeException failure) {
            android.util.Log.w("My2027", "Cannot play adhan", failure);
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        playing = false;
        if (player != null) player.release();
        if (focus != null) getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
