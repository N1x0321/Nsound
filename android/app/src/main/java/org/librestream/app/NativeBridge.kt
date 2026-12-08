package org.librestream.app

import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Órdenes de la interfaz (JavaScript → Kotlin): leer YouTube/LRCLIB sin CORS, descargar contenido libre
 * y ajustar el bloqueo de anuncios. Cada llamada responde con window.__nativeResolve(id, ok, valor).
 */
class NativeBridge(private val activity: MainActivity, private val web: WebView) {

    private val io = Executors.newCachedThreadPool()
    private val MAX_DOWNLOAD = 800_000_000L   // tope por descarga (≈ 800 MB)

    init {
        // Los botones de la notificación y de la pantalla de bloqueo vuelven a la interfaz como eventos
        PlaybackService.listener = { cmd, pos -> emit("{\"type\":\"remote\",\"cmd\":\"$cmd\",\"position\":$pos}") }
    }
    private val fetchHosts = setOf("www.youtube.com", "lrclib.net", "n1x0321.github.io",
        "open.spotify.com", "api.deezer.com", "music.apple.com", "soundcloud.com")
    private val userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
    private val downloadsDir get() = File(activity.filesDir, "downloads").apply { mkdirs() }

    /** Entrada del puente por mensajes web (solo marco principal del sitio propio): [id, nombre, carga]. */
    fun onMessage(raw: String) {
        try {
            val a = org.json.JSONArray(raw)
            call(a.getInt(0), a.getString(1), a.getString(2))
        } catch (_: Exception) { /* mensaje mal formado: se ignora */ }
    }

    @JavascriptInterface
    fun call(id: Int, name: String, payload: String) {
        io.execute {
            try {
                val p = JSONObject(payload)
                when (name) {
                    "fetchText" -> resolve(id, true, JSONObject.quote(fetchText(p.getString("url"))))
                    "postJson" -> resolve(id, true, JSONObject.quote(postJson(p.getString("url"), p.getString("body"))))
                    "download" -> resolve(id, true, download(p).toString())
                    "deleteDownload" -> {
                        if (!p.isNull("file")) File(downloadsDir, safeName(p.getString("file"))).delete()
                        resolve(id, true, "\"ok\"")
                    }
                    "saveText" -> {
                        activity.saveText(p.optString("name", "nsound.json"), p.optString("text"))
                        resolve(id, true, "\"ok\"")
                    }
                    "nowPlaying" -> {
                        PlaybackService.update(activity, p.optString("title"), p.optString("artist"), p.optString("album"), p.optString("artwork"),
                            p.optDouble("duration", 0.0), p.optDouble("position", 0.0), p.optBoolean("playing", true))
                        resolve(id, true, "\"ok\"")
                    }
                    "nowPlayingState" -> {
                        PlaybackService.state(activity, p.optDouble("position", 0.0), p.optDouble("duration", 0.0), p.optBoolean("playing", false))
                        resolve(id, true, "\"ok\"")
                    }
                    "bgLog" -> { BgLog.add("página", p.optString("msg").take(160)); resolve(id, true, "\"ok\"") }
                    "bgReport" -> resolve(id, true, JSONObject.quote(activity.bgReport()))
                    "bgClear" -> { BgLog.clear(); resolve(id, true, "\"ok\"") }
                    "batteryInfo" -> resolve(id, true, activity.batteryInfo().toString())
                    "batteryRequest" -> resolve(id, true, JSONObject.quote(activity.openBatterySettings()))
                    "appSettings" -> resolve(id, true, JSONObject.quote(activity.openAppSettings()))
                    "autostartSettings" -> resolve(id, true, JSONObject.quote(activity.openAutostartSettings()))
                    "setAdBlock" -> {
                        activity.adBlockEnabled = p.optBoolean("enabled", true)
                        resolve(id, true, "\"ok\"")
                    }
                    "appVersion" -> resolve(id, true, JSONObject.quote(BuildConfig.VERSION_NAME))
                    "openUrl" -> { activity.openReleasePage(p.getString("url")); resolve(id, true, "\"ok\"") }
                    else -> resolve(id, false, JSONObject.quote("Orden desconocida: $name"))
                }
            } catch (e: Exception) {
                resolve(id, false, JSONObject.quote(e.message ?: e.javaClass.simpleName))
            }
        }
    }

    /** `literal` ya es JavaScript válido (cadena entre comillas u objeto JSON). */
    private fun resolve(id: Int, ok: Boolean, literal: String) {
        web.post { web.evaluateJavascript("window.__nativeResolve($id,$ok,$literal)", null) }
    }

    private fun emit(literal: String) {
        web.post { web.evaluateJavascript("window.__nativeEvent && window.__nativeEvent($literal)", null) }
    }

    private fun safeName(name: String): String {
        val cleaned = File(name).name.replace(Regex("[^A-Za-z0-9._-]"), "_")
        return cleaned.ifEmpty { "descarga" }
    }

    private fun open(urlString: String): HttpURLConnection {
        val url = URL(urlString)
        require(url.protocol == "https") { "Solo se admiten direcciones https" }
        return (url.openConnection() as HttpURLConnection).apply {
            connectTimeout = 15_000
            readTimeout = 30_000
            instanceFollowRedirects = false   // las redirecciones se siguen a mano, comprobando cada salto
            setRequestProperty("User-Agent", userAgent)
            setRequestProperty("Accept-Language", "es-ES,es;q=0.9,en;q=0.8")
        }
    }

    /** Abre la dirección siguiendo las redirecciones a mano: cada salto debe ser https y de un host permitido. */
    private fun openFollowing(urlString: String, hostOk: (String) -> Boolean): HttpURLConnection {
        var current = urlString
        repeat(6) {
            val conn = open(current)
            val status = conn.responseCode
            if (status in 301..303 || status == 307 || status == 308) {
                val loc = conn.getHeaderField("Location")
                conn.disconnect()
                requireNotNull(loc) { "Redirección sin destino" }
                val next = URL(URL(current), loc)
                require(next.protocol == "https" && hostOk(next.host)) { "Redirección no permitida" }
                current = next.toString()
            } else return conn
        }
        throw IllegalStateException("Demasiadas redirecciones")
    }

    private fun fetchText(urlString: String): String {
        val host = URL(urlString).host
        require(host in fetchHosts) { "Dirección no permitida" }
        val conn = openFollowing(urlString) { it in fetchHosts }
        try {
            val status = conn.responseCode
            if (status !in 200..299) throw IllegalStateException("HTTP $status")
            return conn.inputStream.use { stream ->
                val bytes = stream.readBytes()
                require(bytes.size <= 12_000_000) { "Respuesta demasiado grande" }
                String(bytes, Charsets.UTF_8)
            }
        } finally {
            conn.disconnect()
        }
    }

    /** POST de JSON solo a YouTube Music (búsqueda de canciones). */
    private fun postJson(urlString: String, body: String): String {
        val url = URL(urlString)
        require(url.protocol == "https" && url.host == "music.youtube.com") { "Dirección no permitida" }
        require(body.length < 20_000) { "Petición demasiado grande" }
        val conn = open(urlString).apply {
            requestMethod = "POST"
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Origin", "https://music.youtube.com")
            setRequestProperty("Referer", "https://music.youtube.com/")
        }
        try {
            conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            val status = conn.responseCode
            if (status !in 200..299) throw IllegalStateException("HTTP $status")
            return conn.inputStream.use { stream ->
                val bytes = stream.readBytes()
                require(bytes.size <= 12_000_000) { "Respuesta demasiado grande" }
                String(bytes, Charsets.UTF_8)
            }
        } finally {
            conn.disconnect()
        }
    }

    private fun download(p: JSONObject): JSONObject {
        val id = p.getString("id")
        val file = File(downloadsDir, safeName(p.getString("filename")))
        val part = File(file.path + ".part")
        val conn = openFollowing(p.getString("url")) { true }   // el catálogo enlaza hosts muy variados; solo https y con tope de tamaño
        try {
            val status = conn.responseCode
            if (status !in 200..299) throw IllegalStateException("HTTP $status")
            val total = conn.contentLengthLong
            require(total <= MAX_DOWNLOAD) { "Descarga demasiado grande" }
            var written = 0L
            var lastEmit = 0L
            conn.inputStream.use { input ->
                part.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    while (true) {
                        val n = input.read(buffer)
                        if (n < 0) break
                        output.write(buffer, 0, n)
                        written += n
                        require(written <= MAX_DOWNLOAD) { "Descarga demasiado grande" }
                        val now = System.currentTimeMillis()
                        if (total > 0 && now - lastEmit > 250) {
                            lastEmit = now
                            emit("{type:'progress',id:${JSONObject.quote(id)},p:${written.toDouble() / total}}")
                        }
                    }
                }
            }
            if (!part.renameTo(file)) { file.delete(); part.renameTo(file) }
            return JSONObject()
                .put("url", "https://${MainActivity.ASSET_HOST}/media/${file.name}")
                .put("bytes", file.length())
                .put("file", file.name)
        } catch (e: Exception) {
            part.delete()
            throw e
        } finally {
            conn.disconnect()
        }
    }
}
