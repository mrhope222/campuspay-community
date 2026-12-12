var CACHE_NAME = "campuspay-app-v2";
var ASSETS = [
  "/campuspay-community/",
  "/campuspay-community/index.html",
  "/campuspay-community/account.html",
  "/campuspay-community/manifest.json",
  "/campuspay-community/logo.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(ASSETS); }));
});

self.addEventListener("fetch", function (e) {
  e.respondWith(
    fetch(e.request).catch(function () { return caches.match(e.request); })
  );
});
