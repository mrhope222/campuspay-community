var CACHE_NAME = "campuspay-app-v6";
var ASSETS = [
  "/campuspay-community/",
  "/campuspay-community/index.html",
  "/campuspay-community/account.html",
  "/campuspay-community/manifest.json",
  "/campuspay-community/icon-192.png",
  "/campuspay-community/icon-512.png"
];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(ASSETS); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    })
  );
});

self.addEventListener("fetch", function (e) {
  e.respondWith(
    fetch(e.request).catch(function () { return caches.match(e.request); })
  );
});
