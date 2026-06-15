1. Bug curl proof (BEFORE fix)
   HTTP/1.1 200 OK
   vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
   content-type: application/json
   Date: Mon, 15 Jun 2026 09:33:23 GMT
   Connection: keep-alive
   Keep-Alive: timeout=5

   (AFTER fix)
   HTTP/1.1 403 Forbidden
   vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch
   content-type: application/json
   Date: Mon, 15 Jun 2026 09:38:55 GMT
   Connection: keep-alive
   Keep-Alive: timeout=5
   Transfer-Encoding: chunked

2. Part - 3c (exporting to airtable)
   Exported 7 tasks, Failed: 0
