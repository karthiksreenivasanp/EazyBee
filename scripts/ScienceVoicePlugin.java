package in.eazybee.app;

import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Locale;

// Included only in the Science preview. Android owns the recording dialog.
// The host receives a transcript once, never reads audio or writes it to disk.
@CapacitorPlugin(name = "ScienceVoice")
public class ScienceVoicePlugin extends Plugin {
    private TextToSpeech engine;
    private boolean ready;
    private String active;
    private PluginCall pending;

    @PluginMethod
    public void listen(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Ask a Class 6 science question");
        try {
            if (i.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("Speech input unavailable");
                return;
            }
            startActivityForResult(call, i, "heard");
        } catch (RuntimeException e) {
            call.reject("Speech input unavailable");
        }
    }

    @ActivityCallback
    private void heard(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        ArrayList<String> words = data == null ? null : data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (result.getResultCode() != Activity.RESULT_OK || words == null || words.isEmpty()) {
            call.reject("No speech received");
            return;
        }
        JSObject answer = new JSObject();
        answer.put("text", words.get(0));
        call.resolve(answer);
    }

    private void end(String id, boolean success) {
        getActivity().runOnUiThread(() -> {
            if (pending == null || !id.equals(active)) return;
            if (success) pending.resolve();
            else pending.reject("Voice unavailable");
            pending = null;
            active = null;
        });
    }

    private void speakPending() {
        if (pending == null) return;
        if (ready) {
            engine.setSpeechRate(pending.getFloat("rate", .92f));
            engine.setPitch(pending.getFloat("pitch", 1f));
        }
        if (!ready || engine.speak(pending.getString("text", ""), TextToSpeech.QUEUE_FLUSH, null, active)
                == TextToSpeech.ERROR) end(active, false);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            cancelVoice();
            active = call.getCallbackId();
            pending = call;
            if (engine != null) {
                if (ready) speakPending();
                return;
            }
            if (getContext().getPackageManager().queryIntentServices(
                    new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE), 0).isEmpty()) {
                end(active, false);
                return;
            }
            engine = new TextToSpeech(getContext(), status -> new android.os.Handler(
                android.os.Looper.getMainLooper()).post(() -> {
                if (engine == null) return;
                ready = status == TextToSpeech.SUCCESS &&
                    (engine.setLanguage(Locale.forLanguageTag("en-IN")) >= 0 || engine.setLanguage(Locale.US) >= 0);
                if (!ready) {
                    if (pending != null) end(active, false);
                    engine.shutdown();
                    engine = null;
                    return;
                }

                engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    public void onStart(String id) {
                        JSObject event = new JSObject();
                        event.put("turn", id);
                        notifyListeners("voiceStart", event);
                    }
                    public void onDone(String id) { end(id, true); }
                    public void onError(String id) { end(id, false); }
                });
                speakPending();
            }));
        });
    }

    private void cancelVoice() {
        if (engine != null && ready) engine.stop();
        if (pending != null) pending.resolve();
        pending = null;
        active = null;
    }
    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> { cancelVoice(); call.resolve(); });
    }
    @Override protected void handleOnPause() { cancelVoice(); }
    @Override protected void handleOnDestroy() {
        cancelVoice();
        if (engine != null) engine.shutdown();
        engine = null;
    }
}
