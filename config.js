/* Online play settings. Edit this file, then bump VERSION in sw.js so phones pick it up.

   Online matches go through a relay server so players on DIFFERENT networks (home Wi-Fi vs mobile data,
   different countries) can play together. The default list below uses free public MQTT-over-WebSocket brokers,
   and the game connects to all of them at once, so it keeps working if one is down.

   Public brokers can be slow or down at times. For the most reliable play, run the small server in
   /server (see README) on a free host and put its address first here, for example:
     window.LD_BROKERS = ['wss://your-app.onrender.com'];
*/
// window.LD_BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
