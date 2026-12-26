'use strict'
function stop({response}) {
  if (response.statusCode === 403) process.exit(43)
  if (response.statusCode === 429) process.exit(29)
}
for (const channel of ['undici:request:headers', 'http.client.response.finish'])
  require('node:diagnostics_channel').subscribe(channel, stop)
