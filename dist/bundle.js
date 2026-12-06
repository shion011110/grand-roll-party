var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio2) {
          var self = this || Howler3;
          if (audio2._unlocked) {
            self._html5AudioPool.push(audio2);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE3 from "three";

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm = null;
  sfx = {};
  muted = false;
  unlocked = false;
  bgmStarted = false;
  init() {
    if (this.bgm) return;
    try {
      this.bgm = new import_howler.Howl({
        src: ["assets/audio/bgm.wav"],
        loop: true,
        volume: 0.24,
        preload: true
      });
      const sfxDefs = {
        click: { src: "assets/audio/click.wav", vol: 0.45 },
        hop: { src: "assets/audio/hop.wav", vol: 0.42 },
        dice: { src: "assets/audio/dice_roll.wav", vol: 0.5 },
        good: { src: "assets/audio/good_event.wav", vol: 0.5 },
        bad: { src: "assets/audio/bad_event.wav", vol: 0.45 },
        bounce: { src: "assets/audio/bounce.wav", vol: 0.45 },
        goal: { src: "assets/audio/goal.wav", vol: 0.58 }
      };
      for (const [key, def] of Object.entries(sfxDefs)) {
        this.sfx[key] = new import_howler.Howl({
          src: [def.src],
          volume: def.vol,
          preload: true
        });
      }
    } catch {
    }
  }
  unlockAndStartBgm() {
    this.init();
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
          void import_howler.Howler.ctx.resume();
        }
      } catch {
      }
    }
    if (!this.bgmStarted && this.bgm && !this.muted) {
      try {
        this.bgm.play();
        this.bgmStarted = true;
      } catch {
      }
    }
  }
  play(key) {
    if (this.muted || !this.unlocked) return;
    try {
      this.sfx[key]?.play();
    } catch {
    }
  }
  toggleMute() {
    this.muted = !this.muted;
    try {
      import_howler.Howler.mute(this.muted);
    } catch {
    }
    if (!this.muted && this.unlocked && this.bgm && !this.bgmStarted) {
      try {
        this.bgm.play();
        this.bgmStarted = true;
      } catch {
      }
    }
    return this.muted;
  }
  isMuted() {
    return this.muted;
  }
};
var audio = new AudioManager();

// src/constants.ts
var TOKEN_COLORS = [
  "#E85D4A",
  // Coral Red
  "#2BB59B",
  // Mint Teal
  "#3B82F6",
  // Sky Blue
  "#F4B41A",
  // Sunny Gold
  "#9B5DE5",
  // Lavender Purple
  "#F15BB5",
  // Berry Pink
  "#00BBF9",
  // Cyan
  "#65A30D",
  // Meadow Green
  "#FB8500",
  // Tangerine
  "#6366F1",
  // Indigo
  "#EC4899",
  // Rose
  "#14B8A6"
  // Emerald
];
var PRESET_AVATARS = [
  { id: "star", label: "\u30B9\u30BF\u30FC", symbol: "\u2605" },
  { id: "crown", label: "\u738B\u51A0", symbol: "\u265B" },
  { id: "clover", label: "\u30AF\u30ED\u30FC\u30D0\u30FC", symbol: "\u2663" },
  { id: "heart", label: "\u30CF\u30FC\u30C8", symbol: "\u2665" },
  { id: "diamond", label: "\u30C0\u30A4\u30E4", symbol: "\u2666" },
  { id: "spade", label: "\u30B9\u30DA\u30FC\u30C9", symbol: "\u2660" },
  { id: "sun", label: "\u592A\u967D", symbol: "\u2600" },
  { id: "moon", label: "\u6708", symbol: "\u263E" },
  { id: "music", label: "\u97F3\u7B26", symbol: "\u266A" },
  { id: "flower", label: "\u30D5\u30E9\u30EF\u30FC", symbol: "\u273F" },
  { id: "flag", label: "\u30D5\u30E9\u30C3\u30B0", symbol: "\u2691" },
  { id: "spark", label: "\u304D\u3089\u3081\u304D", symbol: "\u2726" }
];
var BUILTIN_EVENTS = [
  {
    id: "normal",
    name: "\u901A\u5E38\u30DE\u30B9",
    description: "\u307B\u3063\u3068\u4E00\u606F\u3002\u7279\u306B\u30A4\u30D9\u30F3\u30C8\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
    effectType: "normal",
    value: 0,
    color: "#C9A679",
    icon: "\u30FB",
    isBuiltin: true
  },
  {
    id: "fwd_2",
    name: "\u8FFD\u3044\u98A8\uFF012\u30DE\u30B9\u9032\u3080",
    description: "\u5FC3\u5730\u3088\u3044\u8FFD\u3044\u98A8\u306B\u4E57\u3063\u30662\u30DE\u30B9\u524D\u9032\uFF01",
    effectType: "move_forward",
    value: 2,
    color: "#60A5FA",
    icon: "+2",
    isBuiltin: true
  },
  {
    id: "fwd_3",
    name: "\u30C0\u30C3\u30B7\u30E5\uFF013\u30DE\u30B9\u9032\u3080",
    description: "\u5168\u901F\u529B\u3067\u99C6\u3051\u629C\u3051\u30663\u30DE\u30B9\u9032\u3080\uFF01",
    effectType: "move_forward",
    value: 3,
    color: "#2563EB",
    icon: "+3",
    isBuiltin: true
  },
  {
    id: "back_2",
    name: "\u843D\u3068\u3057\u7A74\uFF012\u30DE\u30B9\u623B\u308B",
    description: "\u3042\u3063\uFF01\u843D\u3068\u3057\u7A74\u306B\u3072\u3063\u304B\u304B\u3063\u30662\u30DE\u30B9\u623B\u308B\u2026",
    effectType: "move_back",
    value: 2,
    color: "#F87171",
    icon: "-2",
    isBuiltin: true
  },
  {
    id: "back_3",
    name: "\u8FF7\u5B50\uFF013\u30DE\u30B9\u623B\u308B",
    description: "\u9053\u3092\u9593\u9055\u3048\u3066\u3057\u307E\u3063\u305F\uFF013\u30DE\u30B9\u5F15\u304D\u8FD4\u3059\u3002",
    effectType: "move_back",
    value: 3,
    color: "#DC2626",
    icon: "-3",
    isBuiltin: true
  },
  {
    id: "skip_1",
    name: "1\u56DE\u4F11\u307F",
    description: "\u304A\u8336\u3092\u98F2\u3093\u3067\u4E00\u4F11\u307F\u3002\u6B21\u306E\u30BF\u30FC\u30F3\u306F\u304A\u4F11\u307F\uFF01",
    effectType: "skip_turn",
    value: 1,
    color: "#A78BFA",
    icon: "\u4F11",
    isBuiltin: true
  },
  {
    id: "roll_again",
    name: "\u3082\u30461\u56DE\u30B5\u30A4\u30B3\u30ED\uFF01",
    description: "\u30E9\u30C3\u30AD\u30FC\u30C1\u30E3\u30F3\u30B9\uFF01\u7D9A\u3051\u3066\u3082\u30461\u56DE\u632F\u308C\u308B\uFF01",
    effectType: "roll_again",
    value: 1,
    color: "#FBBF24",
    icon: "\u518D",
    isBuiltin: true
  },
  {
    id: "pts_plus",
    name: "\u304A\u5B9D\u767A\u898B\uFF01+150pt",
    description: "\u5B9D\u7BB1\u3092\u898B\u3064\u3051\u305F\uFF01\u30DC\u30FC\u30CA\u30B9150\u30DD\u30A4\u30F3\u30C8\u7372\u5F97\uFF01",
    effectType: "points",
    value: 150,
    color: "#34D399",
    icon: "+P",
    isBuiltin: true
  },
  {
    id: "pts_minus",
    name: "\u3044\u305F\u305A\u3089\uFF01-100pt",
    description: "\u304A\u3063\u3068\u3001\u30B3\u30A4\u30F3\u3092\u843D\u3068\u3057\u3066100\u30DD\u30A4\u30F3\u30C8\u6E1B\u5C11\u2026",
    effectType: "points",
    value: -100,
    color: "#FB7185",
    icon: "-P",
    isBuiltin: true
  },
  {
    id: "to_start",
    name: "\u632F\u308A\u51FA\u3057\u306B\u623B\u308B\uFF01",
    description: "\u307E\u3055\u304B\u306E\u5927\u9006\u8EE2\uFF01\uFF1F\u30B9\u30BF\u30FC\u30C8\u5730\u70B9\u307E\u3067\u623B\u308B\uFF01",
    effectType: "back_to_start",
    value: 0,
    color: "#9333EA",
    icon: "\u623B",
    isBuiltin: true
  }
];
var DEFAULT_NAMES = [
  "\u3042\u304A\u3044",
  "\u306F\u308B\u304D",
  "\u3055\u304F\u3089",
  "\u308C\u3093",
  "\u3072\u306A\u305F",
  "\u3086\u3046\u3068",
  "\u3053\u306F\u308B",
  "\u305D\u3089",
  "\u3081\u3044",
  "\u308A\u304F",
  "\u3086\u3044",
  "\u304B\u306A\u305F"
];
function createPlayerConfig(index, nameOverride) {
  const color = TOKEN_COLORS[index % TOKEN_COLORS.length];
  const preset = PRESET_AVATARS[index % PRESET_AVATARS.length].id;
  const fallbackName = index < DEFAULT_NAMES.length ? DEFAULT_NAMES[index] : `\u30D7\u30EC\u30A4\u30E4\u30FC${index + 1}`;
  return {
    id: `p_${index + 1}_${Math.random().toString(36).slice(2, 6)}`,
    name: nameOverride !== void 0 ? nameOverride : fallbackName,
    color,
    avatarPreset: preset,
    avatarDataUrl: null
  };
}
function generateRandomAssignments(tileCount, enabledEventIds, ratio) {
  const pool = enabledEventIds.filter((id) => id !== "normal");
  const assignments = {};
  if (pool.length === 0) return assignments;
  const weighted = [];
  for (const id of pool) {
    const copies = id === "to_start" ? 1 : 4;
    for (let c = 0; c < copies; c++) {
      weighted.push(id);
    }
  }
  for (let i = 1; i < tileCount; i++) {
    if (Math.random() < ratio) {
      const pick = weighted[Math.floor(Math.random() * weighted.length)];
      assignments[i] = pick;
    } else {
      assignments[i] = "normal";
    }
  }
  return assignments;
}
function createDefaultSettings() {
  const playerCount = 4;
  const players = [];
  for (let i = 0; i < playerCount; i++) {
    players.push(createPlayerConfig(i));
  }
  const tileCount = 30;
  const enabledEventIds = BUILTIN_EVENTS.filter((e) => e.id !== "normal").map((e) => e.id);
  return {
    playerCount,
    players,
    tileCount,
    exactGoal: true,
    equalizeJoinRolls: true,
    placementMode: "random",
    randomEventRatio: 0.45,
    enabledEventIds,
    tileAssignments: generateRandomAssignments(tileCount, enabledEventIds, 0.45)
  };
}

// src/platform.ts
var memoryStore = /* @__PURE__ */ new Map();
var STORAGE_KEYS = {
  CUSTOM_EVENTS: "sugoroku_custom_events_v1",
  SETTINGS: "sugoroku_settings_v1"
};
async function storageGet(key, fallback) {
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const val = await pf.get(key, fallback);
      return val ?? fallback;
    } catch {
      return fallback;
    }
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
  }
  return memoryStore.has(key) ? memoryStore.get(key) : fallback;
}
async function storageSet(key, value) {
  memoryStore.set(key, value);
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const serialized = JSON.stringify(value);
      if (serialized.length <= 6e4) {
        await pf.set(key, value);
      }
      return;
    } catch {
      return;
    }
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}
async function loadCustomEvents() {
  const raw = await storageGet(STORAGE_KEYS.CUSTOM_EVENTS, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item.id === "string" && typeof item.name === "string");
}
async function saveCustomEvents(events) {
  const customOnly = events.filter((e) => !e.isBuiltin);
  await storageSet(STORAGE_KEYS.CUSTOM_EVENTS, customOnly);
}
async function loadSavedSettings() {
  const raw = await storageGet(STORAGE_KEYS.SETTINGS, null);
  if (!raw || typeof raw !== "object") return null;
  return raw;
}
async function saveSettingsSnapshot(settings) {
  let candidate = settings;
  const serialized = JSON.stringify(candidate);
  if (serialized.length > 52e3) {
    candidate = {
      ...settings,
      players: settings.players.map((p) => ({ ...p, avatarDataUrl: null }))
    };
  }
  await storageSet(STORAGE_KEYS.SETTINGS, candidate);
}

// src/scene3d.ts
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// src/boardLayout.ts
var TILE_STEP = 2.65;
function buildBoardLayout(tileCount, tileAssignments) {
  const totalNodes = tileCount + 1;
  const cols = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(totalNodes * 1.45))));
  const rawPoints = [];
  for (let i = 0; i < totalNodes; i++) {
    const row = Math.floor(i / cols);
    const colInRow = i % cols;
    const isEvenRow = row % 2 === 0;
    const col = isEvenRow ? colInRow : cols - 1 - colInRow;
    const curveZ = Math.sin(col / Math.max(1, cols - 1) * Math.PI) * 0.45 * (isEvenRow ? -1 : 1);
    const x = col * TILE_STEP;
    const z = row * (TILE_STEP * 1.18) + curveZ;
    const y = 0.14 + Math.sin(i * 0.55) * 0.04;
    rawPoints.push({ x, y, z });
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of rawPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const tiles = rawPoints.map((p, i) => ({
    index: i,
    x: p.x - cx,
    y: p.y,
    z: p.z - cz,
    eventId: i === 0 || i === tileCount ? "normal" : tileAssignments[i] || "normal"
  }));
  const width = Math.max(8, maxX - minX + 6.5);
  const depth = Math.max(8, maxZ - minZ + 6.5);
  return {
    tiles,
    bounds: {
      minX: -width * 0.5,
      maxX: width * 0.5,
      minZ: -depth * 0.5,
      maxZ: depth * 0.5,
      width,
      depth,
      centerX: 0,
      centerZ: 0
    }
  };
}

// src/scene3d.ts
var SugorokuScene3D = class {
  canvas;
  renderer;
  scene;
  camera;
  controls;
  dirLight;
  boardGroup = new THREE.Group();
  tokensGroup = new THREE.Group();
  propsGroup = new THREE.Group();
  overflowGroup = new THREE.Group();
  confettiGroup = new THREE.Group();
  tileMeshes = [];
  tiles = [];
  bounds = {
    minX: -10,
    maxX: 10,
    minZ: -10,
    maxZ: 10,
    width: 20,
    depth: 20,
    centerX: 0,
    centerZ: 0
  };
  gltfLoader = new GLTFLoader();
  texLoader = new THREE.TextureLoader();
  woodTex = null;
  woodNormal = null;
  woodRough = null;
  feltTex = null;
  pawnTemplate = null;
  goalArchTemplate = null;
  pineTemplate = null;
  tokenVisuals = [];
  overflowSprites = /* @__PURE__ */ new Map();
  avatarTexCache = /* @__PURE__ */ new Map();
  tileTexCache = /* @__PURE__ */ new Map();
  diceMesh;
  diceShadow;
  confetti = [];
  cameraMode = "follow";
  focusPoint = new THREE.Vector3(0, 0.3, 0);
  desiredCamOffset = new THREE.Vector3(0, 10.5, 11.5);
  userOrbiting = false;
  autoOrbitAngle = 0;
  raycaster = new THREE.Raycaster();
  pointerDownPos = { x: 0, y: 0 };
  onTileClickCb = null;
  resizeHandler;
  contextLostHandler;
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#f4e6cf");
    this.scene.fog = new THREE.Fog("#f4e6cf", 48, 135);
    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 220);
    this.camera.position.set(0, 12, 14);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 68;
    this.controls.addEventListener("start", () => {
      this.userOrbiting = true;
    });
    this.controls.addEventListener("end", () => {
      this.userOrbiting = false;
    });
    const hemi = new THREE.HemisphereLight(16775662, 13212779, 1.45);
    this.scene.add(hemi);
    this.dirLight = new THREE.DirectionalLight(16774624, 2.25);
    this.dirLight.position.set(16, 28, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 80;
    this.dirLight.shadow.camera.left = -26;
    this.dirLight.shadow.camera.right = 26;
    this.dirLight.shadow.camera.top = 26;
    this.dirLight.shadow.camera.bottom = -26;
    this.dirLight.shadow.bias = -6e-4;
    this.scene.add(this.dirLight);
    const rimLight = new THREE.DirectionalLight(14283519, 0.55);
    rimLight.position.set(-14, 12, -16);
    this.scene.add(rimLight);
    this.scene.add(this.boardGroup);
    this.scene.add(this.propsGroup);
    this.scene.add(this.tokensGroup);
    this.scene.add(this.overflowGroup);
    this.scene.add(this.confettiGroup);
    const { mesh, shadow } = this.createDiceMesh();
    this.diceMesh = mesh;
    this.diceShadow = shadow;
    this.diceMesh.visible = false;
    this.diceShadow.visible = false;
    this.scene.add(this.diceMesh);
    this.scene.add(this.diceShadow);
    this.resizeHandler = () => this.handleResize();
    window.addEventListener("resize", this.resizeHandler);
    this.contextLostHandler = (e) => {
      e.preventDefault();
    };
    this.canvas.addEventListener("webglcontextlost", this.contextLostHandler);
    this.canvas.addEventListener("pointerdown", (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener("pointerup", (e) => {
      if (!this.onTileClickCb) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 8) return;
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        (e.clientX - rect.left) / rect.width * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.tileMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.tileIndex;
        if (typeof idx === "number") {
          this.onTileClickCb(idx);
        }
      }
    });
  }
  async loadAssets() {
    const loadTex = (url, isColor) => new Promise((resolve) => {
      this.texLoader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex);
        },
        void 0,
        () => resolve(null)
      );
    });
    const loadGlb = async (url, targetHeight) => {
      try {
        const gltf = await this.gltfLoader.loadAsync(url);
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 1e-3 ? targetHeight / size.y : 1;
        root.scale.setScalar(scale);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        box2.getCenter(center);
        root.position.set(-center.x, -box2.min.y, -center.z);
        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        return wrapper;
      } catch {
        return null;
      }
    };
    const [wood, woodN, woodR, felt, pawn, goalArch, pine] = await Promise.all([
      loadTex("assets/textures/table_wood.png", true),
      loadTex("assets/textures/table_wood_normal.png", false),
      loadTex("assets/textures/table_wood_roughness.png", false),
      loadTex("assets/textures/felt_mat.png", true),
      loadGlb("assets/models/pawn.glb", 1.15),
      loadGlb("assets/models/goal_arch.glb", 2.4),
      loadGlb("assets/models/pine_prop.glb", 1.9)
    ]);
    this.woodTex = wood;
    this.woodNormal = woodN;
    this.woodRough = woodR;
    this.feltTex = felt;
    this.pawnTemplate = pawn;
    this.goalArchTemplate = goalArch;
    this.pineTemplate = pine;
  }
  setOnTileClick(cb) {
    this.onTileClickCb = cb;
  }
  setCameraMode(mode) {
    this.cameraMode = mode;
    if (mode === "overview") {
      const span = Math.max(this.bounds.width, this.bounds.depth);
      const dist = Math.max(15, span * 0.96);
      this.focusPoint.set(0, 0.2, 0);
      this.camera.position.set(0, dist * 0.85, dist * 0.72);
      this.controls.target.copy(this.focusPoint);
      this.controls.update();
    }
  }
  getCameraMode() {
    return this.cameraMode;
  }
  handleResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
  rebuildBoard(tileCount, tileAssignments, eventsById) {
    const { tiles, bounds } = buildBoardLayout(tileCount, tileAssignments);
    this.tiles = tiles;
    this.bounds = bounds;
    this.tileMeshes = [];
    this.clearGroup(this.boardGroup);
    this.clearGroup(this.propsGroup);
    const halfSpan = Math.max(18, Math.max(bounds.width, bounds.depth) * 0.68);
    this.dirLight.shadow.camera.left = -halfSpan;
    this.dirLight.shadow.camera.right = halfSpan;
    this.dirLight.shadow.camera.top = halfSpan;
    this.dirLight.shadow.camera.bottom = -halfSpan;
    this.dirLight.shadow.camera.updateProjectionMatrix();
    const tableW = bounds.width + 26;
    const tableD = bounds.depth + 26;
    const woodMat = new THREE.MeshStandardMaterial({
      color: 14464134,
      roughness: 0.72,
      metalness: 0.04
    });
    if (this.woodTex) {
      const wt = this.woodTex.clone();
      wt.needsUpdate = true;
      wt.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.map = wt;
    }
    if (this.woodNormal) {
      const wn = this.woodNormal.clone();
      wn.needsUpdate = true;
      wn.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.normalMap = wn;
    }
    if (this.woodRough) {
      const wr = this.woodRough.clone();
      wr.needsUpdate = true;
      wr.repeat.set(Math.max(2, Math.round(tableW / 8)), Math.max(2, Math.round(tableD / 8)));
      woodMat.roughnessMap = wr;
    }
    const tableMesh = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.8, tableD), woodMat);
    tableMesh.position.set(0, -0.45, 0);
    tableMesh.receiveShadow = true;
    this.boardGroup.add(tableMesh);
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bounds.width + 1.4, 0.16, bounds.depth + 1.4),
      new THREE.MeshStandardMaterial({ color: 8014379, roughness: 0.55 })
    );
    frameMesh.position.set(0, -0.02, 0);
    frameMesh.receiveShadow = true;
    this.boardGroup.add(frameMesh);
    const matMat = new THREE.MeshStandardMaterial({
      color: 16050901,
      roughness: 0.9,
      metalness: 0
    });
    if (this.feltTex) {
      const ft = this.feltTex.clone();
      ft.needsUpdate = true;
      ft.repeat.set(Math.max(2, Math.round(bounds.width / 6)), Math.max(2, Math.round(bounds.depth / 6)));
      matMat.map = ft;
    }
    const feltMesh = new THREE.Mesh(new THREE.BoxGeometry(bounds.width, 0.12, bounds.depth), matMat);
    feltMesh.position.set(0, 0.02, 0);
    feltMesh.receiveShadow = true;
    this.boardGroup.add(feltMesh);
    const linkGeo = new THREE.BoxGeometry(0.42, 0.09, 1);
    const linkMat = new THREE.MeshStandardMaterial({ color: 12950381, roughness: 0.65 });
    for (let i = 0; i < tiles.length - 1; i++) {
      const a = tiles[i];
      const b = tiles[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const bridge = new THREE.Mesh(linkGeo, linkMat);
      bridge.scale.z = Math.max(0.4, len - 1.35);
      bridge.position.set((a.x + b.x) * 0.5, 0.09, (a.z + b.z) * 0.5);
      bridge.rotation.y = Math.atan2(dx, dz);
      bridge.receiveShadow = true;
      this.boardGroup.add(bridge);
    }
    const tileBaseGeo = new THREE.BoxGeometry(1.88, 0.22, 1.88);
    const tileTopGeo = new THREE.PlaneGeometry(1.66, 1.66);
    const baseMatCache = /* @__PURE__ */ new Map();
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const isStart = i === 0;
      const isGoal = i === tileCount;
      const ev = eventsById.get(t.eventId) || eventsById.get("normal");
      const rimColor = isStart ? "#2BB59B" : isGoal ? "#F4B41A" : ev.color;
      let baseMat = baseMatCache.get(rimColor);
      if (!baseMat) {
        baseMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(rimColor).lerp(new THREE.Color("#ffffff"), 0.2),
          roughness: 0.45,
          metalness: isGoal ? 0.25 : 0.05
        });
        baseMatCache.set(rimColor, baseMat);
      }
      const baseMesh = new THREE.Mesh(tileBaseGeo, baseMat);
      baseMesh.position.set(t.x, t.y, t.z);
      baseMesh.castShadow = false;
      baseMesh.receiveShadow = true;
      baseMesh.userData.tileIndex = i;
      this.boardGroup.add(baseMesh);
      this.tileMeshes.push(baseMesh);
      const topTex = this.getTileLabelTexture(i, tileCount, ev, isStart, isGoal);
      const topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.55,
        metalness: 0.02
      });
      const topMesh = new THREE.Mesh(tileTopGeo, topMat);
      topMesh.rotation.x = -Math.PI * 0.5;
      topMesh.position.set(t.x, t.y + 0.115, t.z);
      topMesh.receiveShadow = true;
      topMesh.userData.tileIndex = i;
      this.boardGroup.add(topMesh);
      this.tileMeshes.push(topMesh);
    }
    const goalTile = tiles[tiles.length - 1];
    const prevTile = tiles[Math.max(0, tiles.length - 2)];
    if (this.goalArchTemplate) {
      const arch = this.goalArchTemplate.clone();
      arch.position.set(goalTile.x, goalTile.y + 0.11, goalTile.z);
      const angle = Math.atan2(goalTile.x - prevTile.x, goalTile.z - prevTile.z);
      arch.rotation.y = angle + Math.PI * 0.5;
      this.propsGroup.add(arch);
    }
    if (this.pineTemplate) {
      const perimeterSpots = [
        [-bounds.width * 0.5 - 2.1, -bounds.depth * 0.5 - 1.6, 1],
        [bounds.width * 0.5 + 2.1, -bounds.depth * 0.5 - 1.6, 1.15],
        [-bounds.width * 0.5 - 2.2, bounds.depth * 0.5 + 1.8, 0.95],
        [bounds.width * 0.5 + 2.2, bounds.depth * 0.5 + 1.8, 1.1],
        [-bounds.width * 0.5 - 2.3, 0, 0.9],
        [bounds.width * 0.5 + 2.3, 0, 1.05]
      ];
      for (const [px, pz, sc] of perimeterSpots) {
        const tree = this.pineTemplate.clone();
        tree.position.set(px, -0.05, pz);
        tree.scale.setScalar(sc);
        this.propsGroup.add(tree);
      }
    }
    if (this.cameraMode === "overview") {
      this.setCameraMode("overview");
    }
    return tiles;
  }
  syncTokens(players, activePlayerIndex, hopOverride) {
    while (this.tokenVisuals.length < players.length) {
      const idx = this.tokenVisuals.length;
      this.tokenVisuals.push(this.createTokenVisual(players[idx]));
    }
    while (this.tokenVisuals.length > players.length) {
      const removed = this.tokenVisuals.pop();
      this.tokensGroup.remove(removed.group);
    }
    const tileBuckets = /* @__PURE__ */ new Map();
    for (const p of players) {
      if (hopOverride && p.index === hopOverride.playerIndex) continue;
      const list = tileBuckets.get(p.position) || [];
      list.push(p.index);
      tileBuckets.set(p.position, list);
    }
    this.clearGroup(this.overflowGroup);
    this.overflowSprites.clear();
    const MAX_VISIBLE_PER_TILE = 10;
    for (const [tileIdx, indices] of tileBuckets.entries()) {
      const tile = this.tiles[tileIdx] || this.tiles[0];
      if (!tile) continue;
      indices.sort((a, b) => {
        if (a === activePlayerIndex) return -1;
        if (b === activePlayerIndex) return 1;
        const da = (a - activePlayerIndex + players.length) % players.length;
        const db = (b - activePlayerIndex + players.length) % players.length;
        return da - db;
      });
      const visibleCount = Math.min(indices.length, MAX_VISIBLE_PER_TILE);
      const hiddenCount = indices.length - visibleCount;
      for (let slot = 0; slot < indices.length; slot++) {
        const pIdx = indices[slot];
        const p = players[pIdx];
        const tv = this.tokenVisuals[pIdx];
        this.updateTokenAppearance(tv, p, pIdx === activePlayerIndex);
        if (slot >= visibleCount) {
          tv.group.visible = false;
          continue;
        }
        tv.group.visible = true;
        if (visibleCount === 1) {
          tv.group.position.set(tile.x, tile.y + 0.11, tile.z);
          tv.group.scale.setScalar(1);
        } else {
          const angle = slot / visibleCount * Math.PI * 2;
          const radius = visibleCount <= 4 ? 0.44 : 0.62;
          const scale = visibleCount <= 4 ? 0.78 : 0.62;
          tv.group.position.set(
            tile.x + Math.cos(angle) * radius,
            tile.y + 0.11,
            tile.z + Math.sin(angle) * radius
          );
          tv.group.scale.setScalar(scale);
        }
        tv.badgeSprite.visible = visibleCount <= 6 || pIdx === activePlayerIndex;
      }
      if (hiddenCount > 0) {
        const sprite = this.createOverflowCountSprite(`\u4ED6 +${hiddenCount}\u4EBA`);
        sprite.position.set(tile.x, tile.y + 1.85, tile.z);
        this.overflowGroup.add(sprite);
        this.overflowSprites.set(tileIdx, sprite);
      }
    }
    if (hopOverride) {
      const p = players[hopOverride.playerIndex];
      const tv = this.tokenVisuals[hopOverride.playerIndex];
      if (p && tv) {
        this.updateTokenAppearance(tv, p, true);
        tv.group.visible = true;
        tv.group.position.set(hopOverride.x, hopOverride.y, hopOverride.z);
        tv.group.scale.setScalar(1.06);
        tv.badgeSprite.visible = true;
      }
    }
  }
  updateDiceAnimation(active, progress, targetRoll, anchorTileIdx) {
    if (!active) {
      this.diceMesh.visible = false;
      this.diceShadow.visible = false;
      return;
    }
    const tile = this.tiles[anchorTileIdx] || this.tiles[0];
    if (!tile) return;
    this.diceMesh.visible = true;
    this.diceShadow.visible = true;
    const settleT = Math.min(1, progress);
    const bounceHeight = settleT < 0.55 ? Math.sin(settleT / 0.55 * Math.PI) * 2.5 : settleT < 0.88 ? Math.sin((settleT - 0.55) / 0.33 * Math.PI) * 0.65 : settleT < 1 ? Math.sin((settleT - 0.88) / 0.12 * Math.PI) * 0.16 : 0;
    const dx = tile.x + 1.1 * (1 - settleT * 0.35);
    const dz = tile.z + 1.1 * (1 - settleT * 0.35);
    const dy = tile.y + 0.52 + bounceHeight;
    this.diceMesh.position.set(dx, dy, dz);
    this.diceShadow.position.set(dx, tile.y + 0.13, dz);
    const shadowScale = Math.max(0.35, 1 - bounceHeight * 0.22);
    this.diceShadow.scale.setScalar(shadowScale);
    const targetEuler = this.getDiceTargetEuler(targetRoll);
    if (settleT < 1) {
      const spinLeft = 1 - settleT;
      this.diceMesh.rotation.set(
        targetEuler.x + spinLeft * Math.PI * 6,
        targetEuler.y + spinLeft * Math.PI * 5,
        targetEuler.z + spinLeft * Math.PI * 4
      );
    } else {
      this.diceMesh.rotation.copy(targetEuler);
    }
  }
  spawnGoalConfetti(tileIdx) {
    const tile = this.tiles[tileIdx] || this.tiles[this.tiles.length - 1];
    if (!tile) return;
    const colors = ["#E85D4A", "#F4B41A", "#2BB59B", "#3B82F6", "#EC4899", "#A855F7"];
    const geo = new THREE.PlaneGeometry(0.18, 0.12);
    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        tile.x + (Math.random() - 0.5) * 1.6,
        tile.y + 1.4 + Math.random() * 1.2,
        tile.z + (Math.random() - 0.5) * 1.6
      );
      this.confettiGroup.add(mesh);
      this.confetti.push({
        mesh,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 2.8 + Math.random() * 3.4,
        vz: (Math.random() - 0.5) * 3.8,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 2.4 + Math.random() * 0.8
      });
    }
  }
  updateCameraAndEffects(dt, targetWorldPos, isTitleOrbit) {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.vy -= 7.2 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      if (c.life <= 0 || c.mesh.position.y < -0.2) {
        this.confettiGroup.remove(c.mesh);
        c.mesh.material.dispose();
        this.confetti.splice(i, 1);
      }
    }
    if (isTitleOrbit) {
      this.autoOrbitAngle += dt * 0.24;
      const span = Math.max(14, Math.max(this.bounds.width, this.bounds.depth) * 0.78);
      this.controls.target.lerp(new THREE.Vector3(0, 0.3, 0), 1 - Math.exp(-3 * dt));
      const camX = Math.sin(this.autoOrbitAngle) * span;
      const camZ = Math.cos(this.autoOrbitAngle) * span;
      const desiredPos = new THREE.Vector3(camX, span * 0.68, camZ);
      this.camera.position.lerp(desiredPos, 1 - Math.exp(-3 * dt));
      this.controls.update();
      return;
    }
    if (this.cameraMode === "follow" && targetWorldPos && !this.userOrbiting) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      const prevTarget = this.controls.target.clone();
      this.focusPoint.lerp(targetWorldPos, alpha);
      const deltaTarget = this.focusPoint.clone().sub(prevTarget);
      this.controls.target.add(deltaTarget);
      const currentOffset = this.camera.position.clone().sub(this.controls.target);
      const dist = currentOffset.length();
      if (dist > 18 || dist < 6) {
        const clampedOffset = currentOffset.normalize().multiplyScalar(12.5);
        clampedOffset.y = Math.max(7.2, clampedOffset.y);
        this.camera.position.lerp(this.controls.target.clone().add(clampedOffset), alpha);
      } else {
        this.camera.position.add(deltaTarget);
      }
    }
    const pad = 6;
    this.controls.target.x = THREE.MathUtils.clamp(
      this.controls.target.x,
      this.bounds.minX - pad,
      this.bounds.maxX + pad
    );
    this.controls.target.z = THREE.MathUtils.clamp(
      this.controls.target.z,
      this.bounds.minZ - pad,
      this.bounds.maxZ + pad
    );
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0, 4);
    this.controls.update();
  }
  getTileWorldPosition(tileIdx) {
    const t = this.tiles[tileIdx] || this.tiles[0];
    if (!t) return new THREE.Vector3(0, 0.3, 0);
    return new THREE.Vector3(t.x, t.y + 0.4, t.z);
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    window.removeEventListener("resize", this.resizeHandler);
    this.canvas.removeEventListener("webglcontextlost", this.contextLostHandler);
    this.controls.dispose();
    this.renderer.dispose();
  }
  clearGroup(g) {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }
  createTokenVisual(player) {
    const group = new THREE.Group();
    let bodyMesh = null;
    if (this.pawnTemplate) {
      bodyMesh = this.pawnTemplate.clone();
    } else {
      const fallback = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 1, 16),
        new THREE.MeshStandardMaterial({ color: player.color, roughness: 0.35 })
      );
      fallback.position.y = 0.5;
      fallback.castShadow = true;
      bodyMesh = fallback;
    }
    group.add(bodyMesh);
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: "#FFD34E", side: THREE.DoubleSide })
    );
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.y = 0.03;
    ringMesh.visible = false;
    group.add(ringMesh);
    const spriteMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
    const badgeSprite = new THREE.Sprite(spriteMat);
    badgeSprite.position.set(0, 1.55, 0);
    badgeSprite.scale.set(0.74, 0.74, 1);
    group.add(badgeSprite);
    this.tokensGroup.add(group);
    const tv = { group, bodyMesh, badgeSprite, ringMesh, avatarKey: "" };
    this.updateTokenAppearance(tv, player, false);
    return tv;
  }
  updateTokenAppearance(tv, player, isActive) {
    tv.ringMesh.visible = isActive;
    if (tv.bodyMesh) {
      tv.bodyMesh.traverse((obj) => {
        if (obj.isMesh) {
          const m = obj;
          if (!m.userData.tintedMat || m.userData.tintedColor !== player.color) {
            m.material = new THREE.MeshStandardMaterial({
              color: player.color,
              roughness: 0.3,
              metalness: 0.08
            });
            m.userData.tintedMat = true;
            m.userData.tintedColor = player.color;
          }
        }
      });
    }
    const avatarKey = `${player.color}|${player.avatarPreset}|${player.avatarDataUrl || ""}|${isActive ? "1" : "0"}`;
    if (tv.avatarKey !== avatarKey) {
      tv.avatarKey = avatarKey;
      const tex = this.getAvatarTexture(player, isActive);
      tv.badgeSprite.material.map = tex;
      tv.badgeSprite.material.needsUpdate = true;
    }
    tv.badgeSprite.position.y = isActive ? 1.72 : 1.52;
    const s = isActive ? 0.88 : 0.7;
    tv.badgeSprite.scale.set(s, s, 1);
  }
  getAvatarTexture(player, isActive) {
    const key = `${player.color}|${player.avatarPreset}|${player.avatarDataUrl || ""}|${isActive ? "1" : "0"}`;
    const existing = this.avatarTexCache.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const drawBadge = (img) => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.save();
      ctx.beginPath();
      ctx.arc(64, 64, 56, 0, Math.PI * 2);
      ctx.fillStyle = player.color;
      ctx.fill();
      ctx.lineWidth = isActive ? 10 : 7;
      ctx.strokeStyle = isActive ? "#FFD34E" : "#4A2D1A";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 64, 48, 0, Math.PI * 2);
      ctx.clip();
      if (img) {
        ctx.drawImage(img, 16, 16, 96, 96);
      } else {
        ctx.fillStyle = "#FFFDF7";
        ctx.fillRect(14, 14, 100, 100);
        const preset = PRESET_AVATARS.find((a) => a.id === player.avatarPreset) || PRESET_AVATARS[0];
        ctx.fillStyle = player.color;
        ctx.font = "bold 58px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(preset.symbol, 64, 68);
      }
      ctx.restore();
    };
    drawBadge();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.avatarTexCache.set(key, tex);
    if (player.avatarDataUrl) {
      const img = new Image();
      img.onload = () => {
        drawBadge(img);
        tex.needsUpdate = true;
      };
      img.src = player.avatarDataUrl;
    }
    return tex;
  }
  getTileLabelTexture(index, tileCount, ev, isStart, isGoal) {
    const key = `${index}|${tileCount}|${ev.id}|${ev.color}|${ev.icon}|${ev.name}`;
    const existing = this.tileTexCache.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = isStart ? "#D8FAF1" : isGoal ? "#FFF2B2" : "#FFFDF7";
    ctx.fillRect(0, 0, 256, 256);
    const accent = isStart ? "#1B9A83" : isGoal ? "#D99304" : ev.id === "normal" ? "#D6B88C" : ev.color;
    ctx.fillStyle = accent;
    ctx.fillRect(10, 10, 236, 56);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const topLabel = isStart ? "START" : isGoal ? "GOAL!" : `${index}`;
    ctx.fillText(topLabel, 128, 39);
    ctx.fillStyle = isStart ? "#157A67" : isGoal ? "#B46900" : ev.id === "normal" ? "#A68863" : ev.color;
    ctx.font = "bold 64px sans-serif";
    const centerSymbol = isStart ? "\u2691" : isGoal ? "\u265B" : ev.icon || "\u2605";
    ctx.fillText(centerSymbol, 128, 134);
    ctx.fillStyle = "#3B2516";
    ctx.font = "bold 24px sans-serif";
    const bottomText = isStart ? "\u30B9\u30BF\u30FC\u30C8" : isGoal ? `\u30B4\u30FC\u30EB (${tileCount})` : ev.id === "normal" ? "" : ev.name;
    if (bottomText) {
      ctx.fillText(bottomText, 128, 214, 224);
    }
    ctx.strokeStyle = "#7D4E2D";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.tileTexCache.set(key, tex);
    return tex;
  }
  createOverflowCountSprite(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#4A2D1A";
    ctx.beginPath();
    ctx.roundRect(6, 6, 180, 52, 24);
    ctx.fill();
    ctx.strokeStyle = "#FFD34E";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#FFFDF7";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 96, 33);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(1.75, 0.58, 1);
    return sprite;
  }
  createDiceMesh() {
    const faceValues = [3, 4, 1, 6, 2, 5];
    const materials = faceValues.map((val) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#FFFDF7";
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = "#C59B6D";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 120, 120);
      const pipCoords = {
        1: [[64, 64]],
        2: [[36, 36], [92, 92]],
        3: [[36, 36], [64, 64], [92, 92]],
        4: [[36, 36], [92, 36], [36, 92], [92, 92]],
        5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
        6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]]
      };
      ctx.fillStyle = val === 1 ? "#E85D4A" : "#2F1F14";
      const r = val === 1 ? 18 : 11;
      for (const [px, py] of pipCoords[val]) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05 });
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), materials);
    mesh.castShadow = true;
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 20),
      new THREE.MeshBasicMaterial({ color: 3088148, transparent: true, opacity: 0.28 })
    );
    shadow.rotation.x = -Math.PI * 0.5;
    return { mesh, shadow };
  }
  getDiceTargetEuler(roll) {
    switch (roll) {
      case 1:
        return new THREE.Euler(0, 0, 0);
      case 6:
        return new THREE.Euler(Math.PI, 0, 0);
      case 2:
        return new THREE.Euler(-Math.PI * 0.5, 0, 0);
      case 5:
        return new THREE.Euler(Math.PI * 0.5, 0, 0);
      case 3:
        return new THREE.Euler(0, 0, Math.PI * 0.5);
      case 4:
        return new THREE.Euler(0, 0, -Math.PI * 0.5);
      default:
        return new THREE.Euler(0, 0, 0);
    }
  }
};

// src/sugorokuEngine.ts
import * as THREE2 from "three";
var SugorokuEngine = class {
  scene3d;
  screen = "title";
  settings;
  events = [...BUILTIN_EVENTS];
  eventsById = /* @__PURE__ */ new Map();
  tiles = [];
  players = [];
  activePlayerIndex = 0;
  finishedCount = 0;
  turnCount = 1;
  turnPhase = "waiting_roll";
  lastRoll = null;
  pendingRoll = null;
  phaseTimer = 0;
  paused = false;
  autoRollMode = "off";
  banner = null;
  hopSeq = null;
  diceAnchorTile = 0;
  chainEventDepth = 0;
  isBonusRollPending = false;
  catchUpBurstActive = false;
  inCatchUpTurn = false;
  onUiChange;
  constructor(scene3d, initialSettings, onUiChange) {
    this.scene3d = scene3d;
    this.settings = initialSettings;
    this.onUiChange = onUiChange;
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.resetMatch(false);
  }
  setCustomEvents(customEvents) {
    this.events = [...BUILTIN_EVENTS, ...customEvents];
    this.rebuildEventMap();
    this.rebuildBoardPreview();
  }
  getEvents() {
    return this.events;
  }
  getEventsMap() {
    return this.eventsById;
  }
  addCustomEvent(ev) {
    this.events.push(ev);
    if (!this.settings.enabledEventIds.includes(ev.id)) {
      this.settings.enabledEventIds.push(ev.id);
    }
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.onUiChange();
  }
  removeCustomEvent(id) {
    this.events = this.events.filter((e) => e.id !== id || e.isBuiltin);
    this.settings.enabledEventIds = this.settings.enabledEventIds.filter((eid) => eid !== id);
    for (const [k, v] of Object.entries(this.settings.tileAssignments)) {
      if (v === id) {
        this.settings.tileAssignments[Number(k)] = "normal";
      }
    }
    this.rebuildEventMap();
    this.rebuildBoardPreview();
    this.onUiChange();
  }
  getSettings() {
    return this.settings;
  }
  updateSettings(next) {
    this.settings = next;
    this.rebuildBoardPreview();
    if (this.screen === "title" || this.screen === "setup") {
      this.resetMatch(false);
    }
    this.onUiChange();
  }
  setEqualizeJoinRolls(enabled) {
    this.settings.equalizeJoinRolls = enabled;
    if (!enabled) {
      this.catchUpBurstActive = false;
      this.inCatchUpTurn = false;
    } else {
      const active = this.getActivePlayer();
      if (active?.isLateJoiner && this.getMaxOtherTurns(active.index) - active.turnsTaken >= 2) {
        this.inCatchUpTurn = true;
      }
    }
    this.onUiChange();
  }
  setExactGoal(enabled) {
    this.settings.exactGoal = enabled;
    this.onUiChange();
  }
  getMaxOtherTurns(playerIndex) {
    let max = 0;
    for (const p of this.players) {
      if (p.index !== playerIndex && p.turnsTaken > max) {
        max = p.turnsTaken;
      }
    }
    return max;
  }
  getMaxCurrentTurns() {
    let max = 0;
    for (const p of this.players) {
      if (p.turnsTaken > max) {
        max = p.turnsTaken;
      }
    }
    return max;
  }
  getRemainingCatchUpRolls(player) {
    if (!player || player.finished || !this.settings.equalizeJoinRolls || !player.isLateJoiner) {
      return 0;
    }
    const diff = Math.max(0, this.getMaxOtherTurns(player.index) - player.turnsTaken);
    if (player.index === this.activePlayerIndex && this.inCatchUpTurn) {
      return diff;
    }
    return diff >= 2 ? diff : 0;
  }
  isCatchUpBurstActive() {
    return this.catchUpBurstActive;
  }
  getSuggestedJoinPositions() {
    const maxTile = Math.max(0, this.settings.tileCount - 1);
    const unfinished = this.players.filter((p) => !p.finished);
    const tailRaw = unfinished.length > 0 ? Math.min(...unfinished.map((p) => p.position)) : 0;
    const sum = this.players.reduce((acc, p) => acc + p.position, 0);
    const avgRaw = this.players.length > 0 ? Math.round(sum / this.players.length) : 0;
    return {
      start: 0,
      tail: Math.max(0, Math.min(maxTile, tailRaw)),
      average: Math.max(0, Math.min(maxTile, avgRaw))
    };
  }
  addMidGamePlayer(config, positionMode) {
    if (this.players.length >= 100) return null;
    const suggested = this.getSuggestedJoinPositions();
    const startPos = suggested[positionMode];
    const newIndex = this.players.length;
    const cleanName = config.name.trim() || `\u30D7\u30EC\u30A4\u30E4\u30FC${newIndex + 1}`;
    const storedConfig = {
      ...config,
      name: cleanName
    };
    const nextSettingsPlayers = [...this.settings.players, storedConfig];
    this.settings.players = nextSettingsPlayers;
    this.settings.playerCount = nextSettingsPlayers.length;
    const newPlayer = {
      id: storedConfig.id,
      name: cleanName,
      color: storedConfig.color,
      avatarPreset: storedConfig.avatarPreset,
      avatarDataUrl: storedConfig.avatarDataUrl,
      index: newIndex,
      position: startPos,
      points: 0,
      tileBonusPoints: 0,
      rankPoints: 0,
      rank: null,
      skipNextTurn: false,
      finished: false,
      turnsTaken: 0,
      isLateJoiner: true
    };
    this.players.push(newPlayer);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
    const catchUpCount = this.getMaxOtherTurns(newPlayer.index);
    const posDesc = positionMode === "start" ? "\u30B9\u30BF\u30FC\u30C8\u5730\u70B9\uFF080\u30DE\u30B9\u76EE\uFF09\u304B\u3089\u53C2\u6226\uFF01" : `${startPos}\u30DE\u30B9\u76EE\uFF08${positionMode === "tail" ? "\u6700\u5F8C\u5C3E" : "\u5E73\u5747\u4F4D\u7F6E"}\uFF09\u304B\u3089\u53C2\u6226\uFF01`;
    const rollDesc = this.settings.equalizeJoinRolls && catchUpCount >= 2 ? ` \u81EA\u5206\u306E\u756A\u306B\u8FFD\u3044\u3064\u304D\u5206\uFF08\u8A08${catchUpCount}\u56DE\uFF09\u632F\u308C\u307E\u3059\uFF01` : "";
    this.banner = {
      title: `\u{1F44B} ${newPlayer.name} \u304C\u9014\u4E2D\u53C2\u52A0\u3057\u307E\u3057\u305F\uFF01`,
      desc: `${posDesc}${rollDesc}`,
      tone: "good"
    };
    this.onUiChange();
    return newPlayer;
  }
  startCatchUpBurst() {
    if (this.paused || this.screen !== "playing" || this.turnPhase !== "waiting_roll") return;
    const active = this.getActivePlayer();
    if (!active || active.finished) return;
    if (this.getRemainingCatchUpRolls(active) <= 0 && !this.isBonusRollPending) return;
    this.catchUpBurstActive = true;
    this.rollDice();
  }
  rebuildBoardPreview() {
    this.tiles = this.scene3d.rebuildBoard(
      this.settings.tileCount,
      this.settings.tileAssignments,
      this.eventsById
    );
  }
  setScreen(next) {
    this.screen = next;
    if (next === "setup") {
      this.scene3d.setCameraMode("overview");
    } else if (next === "playing") {
      this.scene3d.setCameraMode("follow");
    }
    this.onUiChange();
  }
  getScreen() {
    return this.screen;
  }
  getPlayers() {
    return this.players;
  }
  getActivePlayer() {
    return this.players[this.activePlayerIndex] || null;
  }
  getTurnPhase() {
    return this.turnPhase;
  }
  getTurnCount() {
    return this.turnCount;
  }
  getFinishedCount() {
    return this.finishedCount;
  }
  getLastRoll() {
    return this.lastRoll;
  }
  getBanner() {
    return this.banner;
  }
  getAutoRollMode() {
    return this.autoRollMode;
  }
  cycleAutoRollMode() {
    if (this.autoRollMode === "off") this.autoRollMode = "normal";
    else if (this.autoRollMode === "normal") this.autoRollMode = "fast";
    else this.autoRollMode = "off";
    this.onUiChange();
    return this.autoRollMode;
  }
  startMatch() {
    this.rebuildBoardPreview();
    this.resetMatch(true);
    this.screen = "playing";
    this.scene3d.setCameraMode("follow");
    this.onUiChange();
  }
  resetMatch(announceTurn) {
    const count = Math.max(2, Math.min(100, this.settings.playerCount));
    this.players = [];
    for (let i = 0; i < count; i++) {
      const cfg = this.settings.players[i];
      this.players.push({
        id: cfg.id,
        name: cfg.name.trim() || `\u30D7\u30EC\u30A4\u30E4\u30FC${i + 1}`,
        color: cfg.color,
        avatarPreset: cfg.avatarPreset,
        avatarDataUrl: cfg.avatarDataUrl,
        index: i,
        position: 0,
        points: 0,
        tileBonusPoints: 0,
        rankPoints: 0,
        rank: null,
        skipNextTurn: false,
        finished: false,
        turnsTaken: 0
      });
    }
    this.activePlayerIndex = 0;
    this.finishedCount = 0;
    this.turnCount = 1;
    this.turnPhase = "waiting_roll";
    this.lastRoll = null;
    this.pendingRoll = null;
    this.phaseTimer = 0;
    this.hopSeq = null;
    this.chainEventDepth = 0;
    this.isBonusRollPending = false;
    this.catchUpBurstActive = false;
    this.banner = announceTurn ? {
      title: `${this.players[0].name} \u306E\u30BF\u30FC\u30F3\uFF01`,
      desc: "\u30B5\u30A4\u30B3\u30ED\u3092\u632F\u3063\u3066\u51FA\u767A\u3057\u3088\u3046\uFF01",
      tone: "neutral"
    } : null;
    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
  }
  rollDice() {
    if (this.paused || this.screen !== "playing" || this.turnPhase !== "waiting_roll") return;
    const player = this.getActivePlayer();
    if (!player || player.finished) return;
    this.chainEventDepth = 0;
    this.pendingRoll = 1 + Math.floor(Math.random() * 6);
    this.lastRoll = null;
    this.diceAnchorTile = player.position;
    this.turnPhase = "rolling_dice";
    this.phaseTimer = 0;
    if (!this.isBonusRollPending) {
      player.turnsTaken += 1;
    }
    this.isBonusRollPending = false;
    this.banner = {
      title: `${player.name} \u304C\u30B5\u30A4\u30B3\u30ED\u3092\u632F\u3063\u305F\uFF01`,
      desc: "\u904B\u547D\u306E\u76EE\u306F\u2026\uFF1F",
      tone: "neutral"
    };
    audio.play("dice");
    this.onUiChange();
  }
  finishEarlyAndShowResults() {
    if (this.screen !== "playing") return;
    this.hopSeq = null;
    this.pendingRoll = null;
    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    this.screen = "gameover";
    this.onUiChange();
  }
  pause() {
    this.paused = true;
  }
  resume() {
    this.paused = false;
  }
  sim(seconds) {
    const fixedDt = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 1e-4) {
      const dt = Math.min(fixedDt, remaining);
      this.step(dt, true);
      remaining -= dt;
    }
    this.updateSceneCamera(0.016);
  }
  step(dt, headlessSim = false) {
    if (this.paused) return;
    const baseMul = this.autoRollMode === "fast" ? 2.6 : 1;
    const speedMul = this.catchUpBurstActive ? Math.max(baseMul, 2.2) : baseMul;
    const sdt = dt * speedMul;
    if (this.screen === "playing") {
      if (this.turnPhase === "waiting_roll") {
        const active = this.getActivePlayer();
        if (this.catchUpBurstActive) {
          if (active && !active.finished && (this.getRemainingCatchUpRolls(active) > 0 || this.isBonusRollPending)) {
            this.phaseTimer += sdt;
            if (this.phaseTimer >= 0.14) {
              this.rollDice();
            }
          } else {
            this.catchUpBurstActive = false;
          }
        } else if (this.autoRollMode !== "off") {
          this.phaseTimer += sdt;
          const waitLimit = this.autoRollMode === "fast" ? 0.14 : 0.45;
          if (this.phaseTimer >= waitLimit) {
            this.rollDice();
          }
        }
      } else if (this.turnPhase === "rolling_dice") {
        const diceDur = 0.78;
        this.phaseTimer += sdt;
        const progress = Math.min(1, this.phaseTimer / diceDur);
        this.scene3d.updateDiceAnimation(true, progress, this.pendingRoll || 1, this.diceAnchorTile);
        if (this.phaseTimer >= diceDur) {
          const finalRoll = this.pendingRoll || 1;
          this.lastRoll = finalRoll;
          this.pendingRoll = null;
          this.scene3d.updateDiceAnimation(true, 1, finalRoll, this.diceAnchorTile);
          this.beginDiceMovement();
        }
      } else if (this.turnPhase === "moving" && this.hopSeq) {
        this.hopSeq.stepElapsed += sdt;
        if (this.hopSeq.stepElapsed >= this.hopSeq.stepDuration) {
          const landedIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
          const p = this.getActivePlayer();
          if (p) {
            p.position = landedIdx;
          }
          if (!headlessSim) {
            audio.play("hop");
            this.onUiChange();
          }
          this.hopSeq.currentStepIdx += 1;
          this.hopSeq.stepElapsed = 0;
          if (this.hopSeq.currentStepIdx >= this.hopSeq.steps.length) {
            const done = this.hopSeq.onComplete;
            this.hopSeq = null;
            this.scene3d.syncTokens(this.players, this.activePlayerIndex);
            done();
          }
        }
        if (this.hopSeq) {
          this.syncHoppingVisual();
        }
      } else if (this.turnPhase === "event_popup") {
        this.phaseTimer += sdt;
        if (this.phaseTimer >= 1.15) {
          this.advanceToNextTurn(false);
        }
      } else if (this.turnPhase === "goal_celebration") {
        this.phaseTimer += sdt;
        if (this.phaseTimer >= 1.45) {
          if (this.finishedCount >= this.players.length) {
            this.screen = "gameover";
            this.onUiChange();
          } else {
            this.advanceToNextTurn(false);
          }
        }
      }
    }
    if (!headlessSim) {
      this.updateSceneCamera(dt);
    }
  }
  getCameraFocusTarget() {
    if (this.hopSeq) {
      const p = this.getActivePlayer();
      const prevIdx = this.hopSeq.currentStepIdx === 0 ? p?.position ?? 0 : this.hopSeq.steps[this.hopSeq.currentStepIdx - 1];
      const nextIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
      const t = Math.min(1, this.hopSeq.stepElapsed / this.hopSeq.stepDuration);
      const a = this.scene3d.getTileWorldPosition(prevIdx);
      const b = this.scene3d.getTileWorldPosition(nextIdx);
      return a.lerp(b, t);
    }
    const active = this.getActivePlayer();
    if (!active) return null;
    return this.scene3d.getTileWorldPosition(active.position);
  }
  updateSceneCamera(dt) {
    const isTitleOrbit = this.screen === "title";
    const focus = this.getCameraFocusTarget();
    this.scene3d.updateCameraAndEffects(dt, focus, isTitleOrbit);
  }
  beginDiceMovement() {
    const player = this.getActivePlayer();
    const roll = this.lastRoll || 1;
    if (!player) return;
    const goalIdx = this.settings.tileCount;
    const steps = [];
    let bounced = false;
    if (player.position + roll <= goalIdx) {
      for (let s = player.position + 1; s <= player.position + roll; s++) {
        steps.push(s);
      }
    } else if (!this.settings.exactGoal) {
      for (let s = player.position + 1; s <= goalIdx; s++) {
        steps.push(s);
      }
    } else {
      bounced = true;
      for (let s = player.position + 1; s <= goalIdx; s++) {
        steps.push(s);
      }
      const overshoot = player.position + roll - goalIdx;
      for (let b = 1; b <= overshoot; b++) {
        steps.push(Math.max(0, goalIdx - b));
      }
    }
    this.banner = {
      title: `\u30B5\u30A4\u30B3\u30ED\u306E\u76EE\uFF1A${roll}`,
      desc: bounced ? `\u30D4\u30C3\u30BF\u30EA\u3058\u3083\u306A\u3044\uFF01\u30B4\u30FC\u30EB\u3067\u8DF3\u306D\u8FD4\u3063\u3066 ${steps[steps.length - 1]}\u30DE\u30B9\u76EE\u3078` : `${roll}\u30DE\u30B9\u9032\u3080\uFF01`,
      tone: bounced ? "bad" : "neutral"
    };
    if (bounced) audio.play("bounce");
    this.turnPhase = "moving";
    this.hopSeq = {
      steps,
      currentStepIdx: 0,
      stepElapsed: 0,
      stepDuration: 0.22,
      onComplete: () => this.resolveLandedTile()
    };
    this.onUiChange();
  }
  syncHoppingVisual() {
    const player = this.getActivePlayer();
    if (!player || !this.hopSeq) return;
    const prevIdx = this.hopSeq.currentStepIdx === 0 ? player.position : this.hopSeq.steps[this.hopSeq.currentStepIdx - 1];
    const nextIdx = this.hopSeq.steps[this.hopSeq.currentStepIdx];
    const t = Math.min(1, this.hopSeq.stepElapsed / this.hopSeq.stepDuration);
    const a = this.tiles[prevIdx] || this.tiles[0];
    const b = this.tiles[nextIdx] || this.tiles[0];
    const x = THREE2.MathUtils.lerp(a.x, b.x, t);
    const z = THREE2.MathUtils.lerp(a.z, b.z, t);
    const baseY = THREE2.MathUtils.lerp(a.y, b.y, t) + 0.11;
    const arcY = Math.sin(t * Math.PI) * 0.92;
    this.scene3d.syncTokens(this.players, this.activePlayerIndex, {
      playerIndex: player.index,
      x,
      y: baseY + arcY,
      z
    });
  }
  resolveLandedTile() {
    this.scene3d.updateDiceAnimation(false, 0, 1, 0);
    const player = this.getActivePlayer();
    if (!player) return;
    const goalIdx = this.settings.tileCount;
    if (player.position >= goalIdx) {
      this.handleGoalReached(player);
      return;
    }
    const tile = this.tiles[player.position];
    const ev = this.eventsById.get(tile?.eventId || "normal") || this.eventsById.get("normal");
    if (ev.effectType === "normal") {
      this.advanceToNextTurn(false);
      return;
    }
    if (this.chainEventDepth >= 2 && (ev.effectType === "move_forward" || ev.effectType === "move_back" || ev.effectType === "back_to_start")) {
      this.advanceToNextTurn(false);
      return;
    }
    if (ev.effectType === "move_forward") {
      this.chainEventDepth += 1;
      const target = this.settings.exactGoal ? player.position + ev.value <= goalIdx ? player.position + ev.value : Math.max(0, goalIdx - (player.position + ev.value - goalIdx)) : Math.min(goalIdx, player.position + ev.value);
      const steps = [];
      if (target >= player.position) {
        for (let s = player.position + 1; s <= target; s++) steps.push(s);
      } else {
        for (let s = player.position + 1; s <= goalIdx; s++) steps.push(s);
        for (let s = goalIdx - 1; s >= target; s--) steps.push(s);
      }
      audio.play("good");
      this.banner = {
        title: ev.name,
        desc: ev.description || `${ev.value}\u30DE\u30B9\u9032\u3080\uFF01`,
        tone: "good"
      };
      if (steps.length > 0) {
        this.turnPhase = "moving";
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: 0.19,
          onComplete: () => this.resolveLandedTile()
        };
      } else {
        this.turnPhase = "event_popup";
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }
    if (ev.effectType === "move_back") {
      this.chainEventDepth += 1;
      const target = Math.max(0, player.position - ev.value);
      const steps = [];
      for (let s = player.position - 1; s >= target; s--) steps.push(s);
      audio.play("bad");
      this.banner = {
        title: ev.name,
        desc: ev.description || `${ev.value}\u30DE\u30B9\u623B\u308B\u2026`,
        tone: "bad"
      };
      if (steps.length > 0) {
        this.turnPhase = "moving";
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: 0.19,
          onComplete: () => this.resolveLandedTile()
        };
      } else {
        this.turnPhase = "event_popup";
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }
    if (ev.effectType === "back_to_start") {
      this.chainEventDepth += 1;
      const steps = [];
      for (let s = player.position - 1; s >= 0; s--) steps.push(s);
      audio.play("bad");
      this.banner = {
        title: ev.name,
        desc: ev.description || "\u30B9\u30BF\u30FC\u30C8\u5730\u70B9\u3078\u623B\u3055\u308C\u308B\uFF01",
        tone: "bad"
      };
      if (steps.length > 0) {
        this.turnPhase = "moving";
        this.hopSeq = {
          steps,
          currentStepIdx: 0,
          stepElapsed: 0,
          stepDuration: Math.max(0.08, Math.min(0.16, 1.4 / steps.length)),
          onComplete: () => {
            this.turnPhase = "event_popup";
            this.phaseTimer = 0;
            this.onUiChange();
          }
        };
      } else {
        this.turnPhase = "event_popup";
        this.phaseTimer = 0;
      }
      this.onUiChange();
      return;
    }
    if (ev.effectType === "skip_turn") {
      player.skipNextTurn = true;
      audio.play("bad");
      this.banner = {
        title: ev.name,
        desc: ev.description || "\u6B21\u306E\u30BF\u30FC\u30F3\u306F1\u56DE\u4F11\u307F\uFF01",
        tone: "bad"
      };
      this.turnPhase = "event_popup";
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }
    if (ev.effectType === "roll_again") {
      this.isBonusRollPending = true;
      audio.play("good");
      const rem = this.getRemainingCatchUpRolls(player);
      this.banner = {
        title: `\u{1F3B2} ${ev.name}`,
        desc: rem > 0 ? `${player.name} \u306F\u30DC\u30FC\u30CA\u30B9\u3067\u3082\u30461\u56DE\u632F\u308C\u308B\uFF01\uFF08\u8FFD\u3044\u3064\u304D\u6B8B${rem}\u56DE\u3082\u7D99\u7D9A\uFF09` : `${player.name} \u306F\u7D9A\u3051\u3066\u3082\u30461\u56DE\u30B5\u30A4\u30B3\u30ED\u3092\u632F\u308C\u308B\uFF01`,
        tone: "good"
      };
      this.turnPhase = "waiting_roll";
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }
    if (ev.effectType === "points") {
      player.tileBonusPoints += ev.value;
      player.points = player.rankPoints + player.tileBonusPoints;
      const isGood = ev.value >= 0;
      audio.play(isGood ? "good" : "bad");
      this.banner = {
        title: ev.name,
        desc: `${player.name} \u306E\u30DD\u30A4\u30F3\u30C8 ${isGood ? "+" : ""}${ev.value} pt\uFF01`,
        tone: isGood ? "good" : "bad"
      };
      this.turnPhase = "event_popup";
      this.phaseTimer = 0;
      this.onUiChange();
      return;
    }
    audio.play("good");
    this.banner = {
      title: ev.name,
      desc: ev.description || "\u30A4\u30D9\u30F3\u30C8\u767A\u751F\uFF01",
      tone: "neutral"
    };
    this.turnPhase = "event_popup";
    this.phaseTimer = 0;
    this.onUiChange();
  }
  handleGoalReached(player) {
    player.position = this.settings.tileCount;
    player.finished = true;
    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.finishedCount += 1;
    player.rank = this.finishedCount;
    const total = this.players.length;
    const basePlacement = (total - player.rank + 1) * 100;
    const podiumBonus = player.rank === 1 ? 200 : player.rank === 2 ? 100 : player.rank === 3 ? 50 : 0;
    player.rankPoints = basePlacement + podiumBonus;
    player.points = player.rankPoints + player.tileBonusPoints;
    audio.play("goal");
    this.scene3d.spawnGoalConfetti(this.settings.tileCount);
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
    this.banner = {
      title: `\u{1F389} ${player.name} \u304C ${player.rank}\u4F4D\u3067\u30B4\u30FC\u30EB\uFF01`,
      desc: `\u9806\u4F4D\u30DD\u30A4\u30F3\u30C8 +${player.rankPoints} pt\uFF08\u5408\u8A08 ${player.points} pt\uFF09`,
      tone: "goal"
    };
    this.turnPhase = "goal_celebration";
    this.phaseTimer = 0;
    this.onUiChange();
  }
  advanceToNextTurn(fromSkip) {
    if (this.finishedCount >= this.players.length) {
      this.catchUpBurstActive = false;
      this.isBonusRollPending = false;
      this.inCatchUpTurn = false;
      this.screen = "gameover";
      this.onUiChange();
      return;
    }
    const current = this.getActivePlayer();
    if (current && !current.finished && current.isLateJoiner && this.settings.equalizeJoinRolls) {
      const remCatchUp = Math.max(0, this.getMaxOtherTurns(current.index) - current.turnsTaken);
      if (remCatchUp > 0) {
        this.inCatchUpTurn = true;
        this.turnPhase = "waiting_roll";
        this.phaseTimer = 0;
        this.banner = {
          title: `\u26A1 \u8FFD\u3044\u3064\u304D\u30ED\u30FC\u30EB\uFF08\u3042\u3068 ${remCatchUp} \u56DE\uFF09`,
          desc: `${current.name} \u306F\u4ED6\u306E\u53C2\u52A0\u8005\u3068\u540C\u3058\u56DE\u6570\u306B\u306A\u308B\u307E\u3067\u7D9A\u3051\u3066\u632F\u308C\u307E\u3059\uFF01`,
          tone: "good"
        };
        this.scene3d.syncTokens(this.players, this.activePlayerIndex);
        this.onUiChange();
        return;
      }
      current.isLateJoiner = false;
    }
    this.catchUpBurstActive = false;
    this.isBonusRollPending = false;
    this.inCatchUpTurn = false;
    const total = this.players.length;
    let nextIdx = (this.activePlayerIndex + 1) % total;
    let safety = 0;
    while (safety < total * 2) {
      const candidate = this.players[nextIdx];
      if (!candidate.finished) {
        if (candidate.skipNextTurn) {
          candidate.skipNextTurn = false;
          const unfinishedCount = this.players.filter((p) => !p.finished).length;
          if (unfinishedCount > 1) {
            candidate.turnsTaken += 1;
            this.activePlayerIndex = nextIdx;
            this.turnCount += 1;
            this.banner = {
              title: `${candidate.name} \u306F1\u56DE\u4F11\u307F\uFF01`,
              desc: "\u6B21\u306E\u30D7\u30EC\u30A4\u30E4\u30FC\u3078\u9032\u307F\u307E\u3059\u3002",
              tone: "bad"
            };
            this.turnPhase = "event_popup";
            this.phaseTimer = 0.25;
            this.scene3d.syncTokens(this.players, this.activePlayerIndex);
            this.onUiChange();
            return;
          }
        }
        break;
      }
      nextIdx = (nextIdx + 1) % total;
      safety += 1;
    }
    this.activePlayerIndex = nextIdx;
    this.turnCount += 1;
    this.turnPhase = "waiting_roll";
    this.phaseTimer = 0;
    const active = this.getActivePlayer();
    if (active && active.isLateJoiner && this.settings.equalizeJoinRolls && this.getMaxOtherTurns(active.index) - active.turnsTaken >= 2) {
      this.inCatchUpTurn = true;
    }
    if (active && !fromSkip) {
      const nextCatchUp = this.getRemainingCatchUpRolls(active);
      if (nextCatchUp > 0) {
        this.banner = {
          title: `${active.name} \u306E\u30BF\u30FC\u30F3\uFF01\uFF08\u8FFD\u3044\u3064\u304D\u6B8B\u308A ${nextCatchUp} \u56DE\uFF09`,
          desc: `\u4ED6\u306E\u53C2\u52A0\u8005\u3068\u540C\u3058\u56DE\u6570\u306B\u306A\u308B\u307E\u3067\u9023\u7D9A\u3067\u30B5\u30A4\u30B3\u30ED\u3092\u632F\u308C\u307E\u3059\uFF01`,
          tone: "good"
        };
      } else {
        this.banner = {
          title: `${active.name} \u306E\u30BF\u30FC\u30F3\uFF01`,
          desc: `\u73FE\u5728 ${active.position} / ${this.settings.tileCount} \u30DE\u30B9`,
          tone: "neutral"
        };
      }
    }
    this.scene3d.syncTokens(this.players, this.activePlayerIndex);
    this.onUiChange();
  }
  rebuildEventMap() {
    this.eventsById.clear();
    for (const ev of this.events) {
      this.eventsById.set(ev.id, ev);
    }
  }
};

// src/ui.ts
var SugorokuUI = class {
  root;
  engine;
  scene3d;
  activeTab = "players";
  selectedBrushId = "fwd_2";
  peekBoard = false;
  showRankDrawer = window.innerWidth >= 960;
  // In-game modal & mid-game join draft state
  inGameModal = null;
  joinDraft = null;
  joinPosMode = "start";
  joinFormError = "";
  // Custom event form state
  newEvName = "";
  newEvDesc = "";
  newEvType = "move_forward";
  newEvValue = 2;
  newEvColor = "#10B981";
  newEvIcon = "\u2605";
  eventFormError = "";
  constructor(root, engine, scene3d) {
    this.root = root;
    this.engine = engine;
    this.scene3d = scene3d;
  }
  render() {
    const screen = this.engine.getScreen();
    if (screen === "title") {
      this.inGameModal = null;
      this.scene3d.setOnTileClick(null);
      this.renderTitle();
    } else if (screen === "setup") {
      this.inGameModal = null;
      this.renderSetup();
    } else if (screen === "playing") {
      this.scene3d.setOnTileClick(null);
      this.renderPlaying();
    } else {
      this.inGameModal = null;
      this.scene3d.setOnTileClick(null);
      this.renderGameOver();
    }
  }
  renderTitle() {
    const s = this.engine.getSettings();
    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-crest">
          <div class="title-kicker">3D \u30C6\u30FC\u30D6\u30EB\u30C8\u30C3\u30D7\u53CC\u516D</div>
          <h1 class="title-heading">\u30B0\u30E9\u30F3\u30C9\u30ED\u30FC\u30EB\u30FB\u30D1\u30FC\u30C6\u30A3\u30FC\uFF01</h1>
          <p class="title-sub">
            \u7ACB\u4F53\u30DC\u30FC\u30C9\u306E\u4E0A\u3092\u30B3\u30DE\u304C\u8DF3\u306D\u308B\uFF012\u301C100\u4EBA\u5BFE\u6226\uFF0610\u301C100\u30DE\u30B9\u3092\u81EA\u7531\u306B\u30AB\u30B9\u30BF\u30DE\u30A4\u30BA\u3067\u304D\u308B\u307F\u3093\u306A\u7684\u53CC\u516D\u30B2\u30FC\u30E0
          </p>
          <div class="title-badges">
            <span class="badge-pill">\u{1F465} ${s.playerCount}\u4EBA\u5BFE\u6226</span>
            <span class="badge-pill">\u{1F5FA}\uFE0F ${s.tileCount}\u30DE\u30B9</span>
            <span class="badge-pill">\u{1F3AF} \u30D4\u30C3\u30BF\u30EA\u30B4\u30FC\u30EB: ${s.exactGoal ? "ON" : "OFF"}</span>
            <span class="badge-pill">\u{1F3B2} \u9014\u4E2D\u53C2\u52A0\u56DE\u6570\u5408\u308F\u305B: ${s.equalizeJoinRolls ? "ON" : "OFF"}</span>
            <span class="badge-pill">\u2728 \u30AB\u30B9\u30BF\u30E0\u9805\u76EE\u5BFE\u5FDC</span>
          </div>
          <div class="title-actions">
            <button id="btn-title-start" class="btn btn-primary btn-lg" aria-label="Start">\u{1F3B2} START\uFF5C\u30B2\u30FC\u30E0\u30B9\u30BF\u30FC\u30C8</button>
            <button id="btn-title-setup" class="btn btn-gold btn-lg">\u2699\uFE0F \u8A73\u7D30\u8A2D\u5B9A\uFF08\u4EBA\u6570\u30FB\u30DE\u30B9\u30FB\u9805\u76EE\uFF09</button>
          </div>
        </div>
      </div>
    `;
    this.root.querySelector("#btn-title-start")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      audio.play("click");
      this.engine.startMatch();
    });
    this.root.querySelector("#btn-title-setup")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      audio.play("click");
      this.peekBoard = false;
      this.engine.setScreen("setup");
    });
  }
  renderSetup() {
    const settings = this.engine.getSettings();
    const invalidIndices = this.getInvalidPlayerIndices(settings);
    const hasInvalidNames = invalidIndices.length > 0;
    if (this.activeTab === "board" && settings.placementMode === "manual") {
      this.scene3d.setOnTileClick((tileIdx) => {
        if (tileIdx <= 0 || tileIdx >= settings.tileCount) return;
        settings.tileAssignments[tileIdx] = this.selectedBrushId;
        this.engine.updateSettings({ ...settings });
        audio.play("click");
      });
    } else {
      this.scene3d.setOnTileClick(null);
    }
    const shellClass = this.peekBoard ? "setup-shell peek-board" : "setup-shell";
    this.root.innerHTML = `
      <div class="${shellClass}">
        <div class="setup-header">
          <h2 class="setup-title">\u{1F3B2} \u53CC\u516D\u30AB\u30B9\u30BF\u30DE\u30A4\u30BA\u8A2D\u5B9A</h2>
          <div class="setup-tabs">
            <button class="tab-btn ${this.activeTab === "players" ? "active" : ""}" data-tab="players">\u{1F465} \u53C2\u52A0\u8005 (${settings.playerCount}\u4EBA)</button>
            <button class="tab-btn ${this.activeTab === "board" ? "active" : ""}" data-tab="board">\u{1F5FA}\uFE0F \u30DE\u30B9\u30FB\u30EB\u30FC\u30EB (${settings.tileCount}\u30DE\u30B9)</button>
            <button class="tab-btn ${this.activeTab === "events" ? "active" : ""}" data-tab="events">\u2728 \u9805\u76EE\u4F5C\u6210</button>
            <button id="btn-toggle-peek" class="btn btn-sm">${this.peekBoard ? "\u5168\u753B\u9762\u8A2D\u5B9A" : "3D\u30DC\u30FC\u30C9\u3092\u898B\u308B"}</button>
          </div>
        </div>
        <div class="setup-body" id="setup-body"></div>
        <div class="setup-footer">
          <div>
            ${hasInvalidNames ? `<span id="setup-validation" class="validation-msg">\u26A0 \u672A\u5165\u529B\u306E\u53C2\u52A0\u8005\u540D\u304C\u3042\u308A\u307E\u3059\uFF08\u540D\u524D\u306F\u5FC5\u9808\u3067\u3059\uFF1A${invalidIndices.slice(0, 5).map((i) => `#${i + 1}`).join(", ")}${invalidIndices.length > 5 ? "\u2026" : ""}\uFF09</span>` : `<span id="setup-validation" style="font-size:13px;font-weight:700;color:#197c69;">\u2713 \u6E96\u5099OK\uFF01\uFF08${settings.playerCount}\u4EBA / ${settings.tileCount}\u30DE\u30B9 / \u30D4\u30C3\u30BF\u30EA:${settings.exactGoal ? "ON" : "OFF"} / \u56DE\u6570\u5408\u308F\u305B:${settings.equalizeJoinRolls ? "ON" : "OFF"}\uFF09</span>`}
          </div>
          <div class="row-wrap">
            <button id="btn-setup-back" class="btn">\u30BF\u30A4\u30C8\u30EB\u3078</button>
            <button id="btn-setup-launch" class="btn btn-primary" ${hasInvalidNames ? "disabled" : ""}>\u{1F3B2} \u3053\u306E\u8A2D\u5B9A\u3067\u30B9\u30BF\u30FC\u30C8\uFF01</button>
          </div>
        </div>
      </div>
    `;
    this.root.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.play("click");
        this.activeTab = btn.dataset.tab;
        this.renderSetup();
      });
    });
    this.root.querySelector("#btn-toggle-peek")?.addEventListener("click", () => {
      audio.play("click");
      this.peekBoard = !this.peekBoard;
      this.scene3d.setCameraMode("overview");
      this.renderSetup();
    });
    this.root.querySelector("#btn-setup-back")?.addEventListener("click", () => {
      audio.play("click");
      this.peekBoard = false;
      this.engine.setScreen("title");
    });
    this.root.querySelector("#btn-setup-launch")?.addEventListener("click", () => {
      const currentInvalid = this.getInvalidPlayerIndices(this.engine.getSettings());
      if (currentInvalid.length > 0) {
        this.activeTab = "players";
        this.renderSetup();
        return;
      }
      audio.unlockAndStartBgm();
      audio.play("click");
      this.peekBoard = false;
      void saveSettingsSnapshot(this.engine.getSettings());
      this.engine.startMatch();
    });
    const body = this.root.querySelector("#setup-body");
    if (this.activeTab === "players") {
      this.renderPlayersTab(body, settings);
    } else if (this.activeTab === "board") {
      this.renderBoardTab(body, settings);
    } else {
      this.renderEventsTab(body, settings);
    }
  }
  renderPlayersTab(container, settings) {
    const count = settings.playerCount;
    container.innerHTML = `
      <div class="section-card">
        <h3>\u5BFE\u6226\u4EBA\u6570\uFF082\u301C100\u4EBA\uFF09</h3>
        <div class="row-wrap">
          <label class="field-label">\u4EBA\u6570:</label>
          <input id="input-player-count" class="input-box" type="number" min="2" max="100" value="${count}" style="width:86px;">
          <input id="range-player-count" type="range" min="2" max="100" value="${count}" style="flex:1;min-width:140px;">
          ${[2, 4, 8, 20, 50, 100].map((n) => `<button class="btn btn-sm preset-count" data-count="${n}">${n}\u4EBA</button>`).join("")}
        </div>
        <div class="row-wrap" style="margin-top:10px;">
          <button id="btn-autofill-names" class="btn btn-sm btn-teal">\u7A7A\u767D\u306E\u540D\u524D\u3092\u81EA\u52D5\u5165\u529B</button>
          <button id="btn-clear-names" class="btn btn-sm">\u540D\u524D\u3092\u30AF\u30EA\u30A2</button>
          <span style="font-size:12px;color:#6e5544;">\u203B\u53C2\u52A0\u8005\u306E\u540D\u524D\u306F\u5FC5\u9808\u3067\u3059\u3002\u753B\u50CF\u306F\u30A2\u30C3\u30D7\u30ED\u30FC\u30C9\u307E\u305F\u306F\u30A2\u30A4\u30B3\u30F3\u9078\u629E\u304C\u3067\u304D\u307E\u3059\u3002</span>
        </div>
      </div>

      <div class="players-grid" id="players-grid"></div>
    `;
    const applyPlayerCount = (nextCount) => {
      const clamped = Math.max(2, Math.min(100, Math.round(nextCount || 2)));
      const players = [...settings.players];
      while (players.length < clamped) {
        players.push(createPlayerConfig(players.length));
      }
      settings.playerCount = clamped;
      settings.players = players.slice(0, clamped);
      this.engine.updateSettings({ ...settings });
    };
    const numInput = container.querySelector("#input-player-count");
    const rangeInput = container.querySelector("#range-player-count");
    numInput.addEventListener("change", () => applyPlayerCount(Number(numInput.value)));
    rangeInput.addEventListener("change", () => applyPlayerCount(Number(rangeInput.value)));
    rangeInput.addEventListener("input", () => {
      numInput.value = rangeInput.value;
    });
    container.querySelectorAll(".preset-count").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.play("click");
        applyPlayerCount(Number(btn.dataset.count));
      });
    });
    container.querySelector("#btn-autofill-names")?.addEventListener("click", () => {
      audio.play("click");
      for (let i = 0; i < settings.playerCount; i++) {
        if (!settings.players[i].name.trim()) {
          settings.players[i].name = createPlayerConfig(i).name;
        }
      }
      this.engine.updateSettings({ ...settings });
    });
    container.querySelector("#btn-clear-names")?.addEventListener("click", () => {
      audio.play("click");
      for (let i = 0; i < settings.playerCount; i++) {
        settings.players[i].name = "";
      }
      this.engine.updateSettings({ ...settings });
    });
    const grid = container.querySelector("#players-grid");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < settings.playerCount; i++) {
      const p = settings.players[i];
      const isInvalid = !p.name.trim();
      const card = document.createElement("div");
      card.className = `player-edit-card ${isInvalid ? "invalid" : ""}`;
      const avatarHtml = this.renderAvatarHtml(p, 44);
      card.innerHTML = `
        ${avatarHtml}
        <div class="player-edit-fields">
          <div class="row-wrap" style="gap:6px;">
            <span style="font-size:11px;font-weight:800;color:#6e5544;">#${i + 1}</span>
            <input class="input-box name-input ${isInvalid ? "invalid" : ""}" type="text" maxlength="20" placeholder="\u540D\u524D\uFF08\u5FC5\u9808\uFF09" value="${this.escapeAttr(p.name)}" style="flex:1;min-width:100px;padding:5px 8px;font-size:13px;">
          </div>
          <div class="mini-tools">
            <button class="color-swatch" title="\u8272\u3092\u5909\u66F4" style="background:${p.color};"></button>
            <button class="btn btn-sm btn-preset-icon" title="\u30A2\u30A4\u30B3\u30F3\u3092\u5909\u66F4" style="padding:3px 7px;font-size:11px;">\u30A2\u30A4\u30B3\u30F3</button>
            <label class="file-label" title="\u753B\u50CF\u3092\u30A2\u30C3\u30D7\u30ED\u30FC\u30C9">
              \u{1F4F7} \u753B\u50CF
              <input type="file" accept="image/*">
            </label>
            ${p.avatarDataUrl ? '<button class="btn btn-sm btn-clear-img" style="padding:3px 6px;font-size:11px;">\xD7</button>' : ""}
          </div>
        </div>
      `;
      const nameInput = card.querySelector(".name-input");
      nameInput.addEventListener("input", () => {
        p.name = nameInput.value;
        const empty = !p.name.trim();
        nameInput.classList.toggle("invalid", empty);
        card.classList.toggle("invalid", empty);
        this.refreshSetupValidationFooter();
      });
      card.querySelector(".color-swatch")?.addEventListener("click", () => {
        audio.play("click");
        const idx = TOKEN_COLORS.indexOf(p.color);
        p.color = TOKEN_COLORS[(idx + 1) % TOKEN_COLORS.length];
        this.engine.updateSettings({ ...settings });
      });
      card.querySelector(".btn-preset-icon")?.addEventListener("click", () => {
        audio.play("click");
        const idx = PRESET_AVATARS.findIndex((a) => a.id === p.avatarPreset);
        p.avatarPreset = PRESET_AVATARS[(idx + 1) % PRESET_AVATARS.length].id;
        p.avatarDataUrl = null;
        this.engine.updateSettings({ ...settings });
      });
      const fileInput = card.querySelector('input[type="file"]');
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const dataUrl = await this.resizeUploadedAvatar(file);
        if (dataUrl) {
          p.avatarDataUrl = dataUrl;
          this.engine.updateSettings({ ...settings });
        }
      });
      card.querySelector(".btn-clear-img")?.addEventListener("click", () => {
        audio.play("click");
        p.avatarDataUrl = null;
        this.engine.updateSettings({ ...settings });
      });
      frag.appendChild(card);
    }
    grid.appendChild(frag);
  }
  renderBoardTab(container, settings) {
    const events = this.engine.getEvents();
    const eventsMap = this.engine.getEventsMap();
    container.innerHTML = `
      <div class="section-card">
        <h3>\u30DE\u30B9\u6570\u3068\u30B4\u30FC\u30EB\u30EB\u30FC\u30EB</h3>
        <div class="row-wrap">
          <label class="field-label">\u30DE\u30B9\u6570\uFF0810\u301C100\uFF09:</label>
          <input id="input-tile-count" class="input-box" type="number" min="10" max="100" value="${settings.tileCount}" style="width:82px;">
          <input id="range-tile-count" type="range" min="10" max="100" value="${settings.tileCount}" style="flex:1;min-width:140px;">
          ${[15, 30, 50, 100].map((n) => `<button class="btn btn-sm preset-tiles" data-tiles="${n}">${n}\u30DE\u30B9</button>`).join("")}
        </div>
        <div class="toggle-row" style="margin-top:8px;">
          <div>
            <div class="field-label">\u{1F3AF} \u30D4\u30C3\u30BF\u30EA\u30B4\u30FC\u30EB\u8A2D\u5B9A</div>
            <div style="font-size:12px;color:#6e5544;">
              ${settings.exactGoal ? "ON\uFF1A\u30B5\u30A4\u30B3\u30ED\u306E\u76EE\u304C\u30B4\u30FC\u30EB\u306B\u30D4\u30C3\u30BF\u30EA\u4E00\u81F4\u3057\u306A\u3044\u3068\u30B4\u30FC\u30EB\u306B\u306A\u3089\u305A\u3001\u4F59\u3063\u305F\u6570\u3060\u3051\u623B\u308A\u307E\u3059\u3002" : "OFF\uFF1A\u30B4\u30FC\u30EB\u4EE5\u4E0A\u306E\u76EE\u304C\u51FA\u308C\u3070\u305D\u306E\u307E\u307E\u30B4\u30FC\u30EB\u6271\u3044\u306B\u306A\u308A\u307E\u3059\u3002"}
            </div>
          </div>
          <button id="btn-toggle-exact" class="btn switch-btn ${settings.exactGoal ? "btn-teal" : ""}">
            ${settings.exactGoal ? "ON\uFF08\u30D4\u30C3\u30BF\u30EA\uFF09" : "OFF\uFF08\u901A\u5E38\uFF09"}
          </button>
        </div>
        <div class="toggle-row" style="margin-top:4px;border-top:1px dashed #e6d1b1;padding-top:10px;">
          <div>
            <div class="field-label">\u{1F3B2} \u9014\u4E2D\u53C2\u52A0\u6642\u306E\u30C0\u30A4\u30B9\u56DE\u6570\u5408\u308F\u305B</div>
            <div style="font-size:12px;color:#6e5544;">
              ${settings.equalizeJoinRolls ? "ON\uFF1A\u9014\u4E2D\u53C2\u52A0\u3057\u305F\u30D7\u30EC\u30A4\u30E4\u30FC\u3082\u3001\u4ED6\u306E\u53C2\u52A0\u8005\u304C\u3059\u3067\u306B\u632F\u3063\u305F\u56DE\u6570\u306B\u8FFD\u3044\u3064\u304F\u307E\u3067\u9023\u7D9A\u3067\u30C0\u30A4\u30B9\u3092\u632F\u308C\u307E\u3059\u3002" : "OFF\uFF1A\u9014\u4E2D\u53C2\u52A0\u3057\u305F\u30D7\u30EC\u30A4\u30E4\u30FC\u3082\u3001\u901A\u5E38\u3069\u304A\u308A1\u30BF\u30FC\u30F3\u306B\u3064\u304D1\u56DE\u3060\u3051\u30C0\u30A4\u30B9\u3092\u632F\u308A\u307E\u3059\u3002"}
            </div>
          </div>
          <button id="btn-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? "btn-teal" : ""}">
            ${settings.equalizeJoinRolls ? "ON\uFF08\u56DE\u6570\u5408\u308F\u305B\uFF09" : "OFF\uFF081\u56DE\u305A\u3064\uFF09"}
          </button>
        </div>
      </div>

      <div class="section-card">
        <h3>\u30DE\u30B9\u306E\u914D\u7F6E\u65B9\u6CD5</h3>
        <div class="row-wrap" style="margin-bottom:10px;">
          <button id="btn-mode-random" class="btn btn-sm ${settings.placementMode === "random" ? "btn-gold" : ""}">\u{1F3B2} \u30E9\u30F3\u30C0\u30E0\u914D\u7F6E</button>
          <button id="btn-mode-manual" class="btn btn-sm ${settings.placementMode === "manual" ? "btn-gold" : ""}">\u270F\uFE0F \u624B\u52D5\u914D\u7F6E\uFF08\u30DE\u30B9\u9078\u629E\uFF09</button>
        </div>
        <div id="placement-panel"></div>
      </div>
    `;
    const applyTileCount = (nextTiles) => {
      const clamped = Math.max(10, Math.min(100, Math.round(nextTiles || 30)));
      settings.tileCount = clamped;
      if (settings.placementMode === "random") {
        settings.tileAssignments = generateRandomAssignments(
          clamped,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
      }
      this.engine.updateSettings({ ...settings });
    };
    const tileNum = container.querySelector("#input-tile-count");
    const tileRange = container.querySelector("#range-tile-count");
    tileNum.addEventListener("change", () => applyTileCount(Number(tileNum.value)));
    tileRange.addEventListener("change", () => applyTileCount(Number(tileRange.value)));
    tileRange.addEventListener("input", () => {
      tileNum.value = tileRange.value;
    });
    container.querySelectorAll(".preset-tiles").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.play("click");
        applyTileCount(Number(btn.dataset.tiles));
      });
    });
    container.querySelector("#btn-toggle-exact")?.addEventListener("click", () => {
      audio.play("click");
      settings.exactGoal = !settings.exactGoal;
      this.engine.updateSettings({ ...settings });
    });
    container.querySelector("#btn-toggle-equalize")?.addEventListener("click", () => {
      audio.play("click");
      settings.equalizeJoinRolls = !settings.equalizeJoinRolls;
      this.engine.updateSettings({ ...settings });
    });
    container.querySelector("#btn-mode-random")?.addEventListener("click", () => {
      audio.play("click");
      settings.placementMode = "random";
      this.engine.updateSettings({ ...settings });
    });
    container.querySelector("#btn-mode-manual")?.addEventListener("click", () => {
      audio.play("click");
      settings.placementMode = "manual";
      this.engine.updateSettings({ ...settings });
    });
    const panel = container.querySelector("#placement-panel");
    if (settings.placementMode === "random") {
      const pct = Math.round(settings.randomEventRatio * 100);
      panel.innerHTML = `
        <div class="row-wrap" style="margin-bottom:10px;">
          <label class="field-label">\u30A4\u30D9\u30F3\u30C8\u30DE\u30B9\u5272\u5408 (${pct}%):</label>
          <input id="range-ev-ratio" type="range" min="10" max="90" step="5" value="${pct}" style="flex:1;min-width:130px;">
          <button id="btn-reroll-board" class="btn btn-sm btn-teal">\u{1F504} \u30E9\u30F3\u30C0\u30E0\u518D\u914D\u7F6E</button>
        </div>
        <div style="font-size:12px;font-weight:700;color:#6e5544;margin-bottom:6px;">\u30E9\u30F3\u30C0\u30E0\u5019\u88DC\u306B\u542B\u3081\u308B\u9805\u76EE\uFF08\u30AF\u30EA\u30C3\u30AF\u3067ON/OFF\uFF09:</div>
        <div class="event-chips">
          ${events.filter((e) => e.id !== "normal").map((e) => {
        const on = settings.enabledEventIds.includes(e.id);
        return `<button class="event-chip ${on ? "selected" : ""}" data-eid="${e.id}">
                <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${e.color};border:1px solid #4a2d1a;"></span>
                ${this.escapeHtml(e.name)}
              </button>`;
      }).join("")}
        </div>
      `;
      const ratioSlider = panel.querySelector("#range-ev-ratio");
      ratioSlider.addEventListener("change", () => {
        settings.randomEventRatio = Number(ratioSlider.value) / 100;
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });
      panel.querySelector("#btn-reroll-board")?.addEventListener("click", () => {
        audio.play("click");
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });
      panel.querySelectorAll(".event-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          audio.play("click");
          const eid = chip.dataset.eid;
          if (settings.enabledEventIds.includes(eid)) {
            settings.enabledEventIds = settings.enabledEventIds.filter((id) => id !== eid);
          } else {
            settings.enabledEventIds.push(eid);
          }
          settings.tileAssignments = generateRandomAssignments(
            settings.tileCount,
            settings.enabledEventIds,
            settings.randomEventRatio
          );
          this.engine.updateSettings({ ...settings });
        });
      });
    } else {
      panel.innerHTML = `
        <div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:700;color:#6e5544;">1) \u914D\u7F6E\u3057\u305F\u3044\u9805\u76EE\u3092\u9078\u3093\u3067\u3001\u4E0B\u306E\u30DE\u30B9\uFF08\u307E\u305F\u306F3D\u30DC\u30FC\u30C9\u4E0A\u306E\u30DE\u30B9\uFF09\u3092\u30AF\u30EA\u30C3\u30AF\uFF01</span>
          <div class="row-wrap">
            <button id="btn-manual-clear" class="btn btn-sm">\u3059\u3079\u3066\u901A\u5E38\u306B\u623B\u3059</button>
            <button id="btn-manual-fill" class="btn btn-sm btn-teal">\u30E9\u30F3\u30C0\u30E0\u3067\u4E00\u62EC\u914D\u7F6E</button>
          </div>
        </div>
        <div class="event-chips" style="margin-bottom:10px;">
          ${events.map(
        (e) => `<button class="event-chip brush-chip ${this.selectedBrushId === e.id ? "selected" : ""}" data-eid="${e.id}">
                <span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${e.color};border:1px solid #4a2d1a;"></span>
                ${this.escapeHtml(e.name)}
              </button>`
      ).join("")}
        </div>
        <div class="tile-editor-grid">
          ${Array.from({ length: settings.tileCount - 1 }, (_, k) => {
        const idx = k + 1;
        const evId = settings.tileAssignments[idx] || "normal";
        const ev = eventsMap.get(evId) || eventsMap.get("normal");
        return `<button class="tile-cell-btn" data-tidx="${idx}" style="--tile-accent:${ev.color};">
              <div class="tile-cell-num">${idx}\u30DE\u30B9\u76EE</div>
              <div class="tile-cell-name">${this.escapeHtml(ev.name)}</div>
            </button>`;
      }).join("")}
        </div>
      `;
      panel.querySelectorAll(".brush-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          audio.play("click");
          this.selectedBrushId = btn.dataset.eid;
          this.renderSetup();
        });
      });
      panel.querySelectorAll(".tile-cell-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          audio.play("click");
          const idx = Number(btn.dataset.tidx);
          settings.tileAssignments[idx] = this.selectedBrushId;
          this.engine.updateSettings({ ...settings });
        });
      });
      panel.querySelector("#btn-manual-clear")?.addEventListener("click", () => {
        audio.play("click");
        settings.tileAssignments = {};
        this.engine.updateSettings({ ...settings });
      });
      panel.querySelector("#btn-manual-fill")?.addEventListener("click", () => {
        audio.play("click");
        settings.tileAssignments = generateRandomAssignments(
          settings.tileCount,
          settings.enabledEventIds,
          settings.randomEventRatio
        );
        this.engine.updateSettings({ ...settings });
      });
    }
  }
  renderEventsTab(container, _settings) {
    const events = this.engine.getEvents();
    const needsValue = ["move_forward", "move_back", "points"].includes(this.newEvType);
    container.innerHTML = `
      <div class="section-card">
        <h3>\u65B0\u3057\u3044\u53CC\u516D\u306E\u9805\u76EE\u3092\u4F5C\u6210</h3>
        <div class="row-wrap" style="margin-bottom:8px;">
          <input id="ev-name" class="input-box" type="text" maxlength="16" placeholder="\u9805\u76EE\u540D\uFF08\u4F8B\uFF1A\u30EF\u30FC\u30D7\uFF014\u30DE\u30B9\u9032\u3080\uFF09" value="${this.escapeAttr(this.newEvName)}" style="flex:1;min-width:190px;">
          <select id="ev-type" class="select-box">
            <option value="move_forward" ${this.newEvType === "move_forward" ? "selected" : ""}>\u3007\u30DE\u30B9\u9032\u3080</option>
            <option value="move_back" ${this.newEvType === "move_back" ? "selected" : ""}>\u3007\u30DE\u30B9\u623B\u308B</option>
            <option value="skip_turn" ${this.newEvType === "skip_turn" ? "selected" : ""}>1\u56DE\u4F11\u307F</option>
            <option value="roll_again" ${this.newEvType === "roll_again" ? "selected" : ""}>\u3082\u30461\u56DE\u30B5\u30A4\u30B3\u30ED</option>
            <option value="points" ${this.newEvType === "points" ? "selected" : ""}>\u30DD\u30A4\u30F3\u30C8\u5897\u6E1B\uFF08+/-\uFF09</option>
            <option value="back_to_start" ${this.newEvType === "back_to_start" ? "selected" : ""}>\u30B9\u30BF\u30FC\u30C8\u306B\u623B\u308B</option>
            <option value="flavor" ${this.newEvType === "flavor" ? "selected" : ""}>\u30D5\u30EA\u30FC\u30A4\u30D9\u30F3\u30C8\uFF08\u30E1\u30C3\u30BB\u30FC\u30B8\u306E\u307F\uFF09</option>
          </select>
          ${needsValue ? `<input id="ev-value" class="input-box" type="number" min="${this.newEvType === "points" ? -1e3 : 1}" max="${this.newEvType === "points" ? 1e3 : 20}" value="${this.newEvValue}" style="width:90px;" title="\u6570\u5024">` : ""}
          <input id="ev-icon" class="input-box" type="text" maxlength="2" value="${this.escapeAttr(this.newEvIcon)}" style="width:52px;text-align:center;" title="\u30DE\u30B9\u8868\u793A\u6587\u5B57">
          <input id="ev-color" type="color" value="${this.newEvColor}" style="width:40px;height:36px;border:2px solid #4a2d1a;border-radius:8px;cursor:pointer;">
        </div>
        <div class="row-wrap">
          <input id="ev-desc" class="input-box" type="text" maxlength="50" placeholder="\u30A4\u30D9\u30F3\u30C8\u767A\u751F\u6642\u306E\u30E1\u30C3\u30BB\u30FC\u30B8\uFF08\u4EFB\u610F\uFF09" value="${this.escapeAttr(this.newEvDesc)}" style="flex:1;min-width:220px;">
          <button id="btn-add-event" class="btn btn-teal">\uFF0B \u9805\u76EE\u3092\u8FFD\u52A0</button>
        </div>
        ${this.eventFormError ? `<div class="validation-msg" style="margin-top:6px;">${this.escapeHtml(this.eventFormError)}</div>` : ""}
      </div>

      <div class="section-card">
        <h3>\u767B\u9332\u6E08\u307F\u306E\u53CC\u516D\u9805\u76EE\u4E00\u89A7\uFF08${events.length}\u4EF6\uFF09</h3>
        <div class="players-grid">
          ${events.map(
      (e) => `<div class="player-edit-card event-list-card" style="--ev-accent:${e.color};">
                <div style="width:34px;height:34px;border-radius:10px;background:${e.color};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;text-shadow:0 1px 2px rgba(0,0,0,0.4);border:1.5px solid rgba(74,45,26,0.28);">
                  ${this.escapeHtml(e.icon)}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-size:13px;font-weight:800;">${this.escapeHtml(e.name)}</div>
                  <div style="font-size:11px;color:#6e5544;">${this.escapeHtml(e.description)}</div>
                </div>
                ${!e.isBuiltin ? `<button class="btn btn-sm btn-del-ev" data-del-id="${e.id}" style="padding:4px 8px;">\u524A\u9664</button>` : '<span style="font-size:10px;font-weight:700;color:#6e5544;">\u6A19\u6E96</span>'}
              </div>`
    ).join("")}
        </div>
      </div>
    `;
    const nameEl = container.querySelector("#ev-name");
    const descEl = container.querySelector("#ev-desc");
    const typeEl = container.querySelector("#ev-type");
    const valEl = container.querySelector("#ev-value");
    const iconEl = container.querySelector("#ev-icon");
    const colorEl = container.querySelector("#ev-color");
    nameEl.addEventListener("input", () => {
      this.newEvName = nameEl.value;
    });
    descEl.addEventListener("input", () => {
      this.newEvDesc = descEl.value;
    });
    typeEl.addEventListener("change", () => {
      this.newEvType = typeEl.value;
      this.newEvValue = this.newEvType === "points" ? 200 : 2;
      this.renderSetup();
    });
    valEl?.addEventListener("input", () => {
      this.newEvValue = Number(valEl.value) || 0;
    });
    iconEl.addEventListener("input", () => {
      this.newEvIcon = iconEl.value;
    });
    colorEl.addEventListener("input", () => {
      this.newEvColor = colorEl.value;
    });
    container.querySelector("#btn-add-event")?.addEventListener("click", () => {
      const trimmed = this.newEvName.trim();
      if (!trimmed) {
        this.eventFormError = "\u9805\u76EE\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
        this.renderSetup();
        return;
      }
      this.eventFormError = "";
      const newEv = {
        id: `custom_${Date.now().toString(36)}`,
        name: trimmed,
        description: this.newEvDesc.trim() || `${trimmed} \u304C\u767A\u52D5\uFF01`,
        effectType: this.newEvType,
        value: this.newEvValue,
        color: this.newEvColor,
        icon: this.newEvIcon.trim() || "\u2605",
        isBuiltin: false
      };
      this.newEvName = "";
      this.newEvDesc = "";
      audio.play("good");
      this.engine.addCustomEvent(newEv);
      void saveCustomEvents(this.engine.getEvents());
    });
    container.querySelectorAll(".btn-del-ev").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.play("click");
        const id = btn.dataset.delId;
        this.engine.removeCustomEvent(id);
        void saveCustomEvents(this.engine.getEvents());
      });
    });
  }
  openInGameModal(modal) {
    if (modal === "join") {
      const nextIdx = this.engine.getPlayers().length;
      if (!this.joinDraft) {
        this.joinDraft = createPlayerConfig(nextIdx);
      }
      this.joinFormError = "";
    }
    this.inGameModal = modal;
    this.engine.pause();
    this.renderPlaying();
  }
  closeInGameModal() {
    this.inGameModal = null;
    this.joinFormError = "";
    this.engine.resume();
    this.renderPlaying();
  }
  renderPlaying() {
    const active = this.engine.getActivePlayer();
    const settings = this.engine.getSettings();
    const players = this.engine.getPlayers();
    const phase = this.engine.getTurnPhase();
    const banner = this.engine.getBanner();
    const autoMode = this.engine.getAutoRollMode();
    const camMode = this.scene3d.getCameraMode();
    const lastRoll = this.engine.getLastRoll();
    const finishedCount = this.engine.getFinishedCount();
    const remCatchUp = this.engine.getRemainingCatchUpRolls(active);
    const isBurst = this.engine.isCatchUpBurstActive();
    const sortedPlayers = [...players].sort((a, b) => {
      if (a.finished && b.finished) return (a.rank || 999) - (b.rank || 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (b.position !== a.position) return b.position - a.position;
      return a.index - b.index;
    });
    const canRoll = phase === "waiting_roll" && !this.inGameModal && !isBurst;
    const autoLabel = autoMode === "off" ? "\u30AA\u30FC\u30C8: OFF" : autoMode === "normal" ? "\u30AA\u30FC\u30C8: \u901A\u5E38" : "\u30AA\u30FC\u30C8: \u9AD8\u901F";
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="active-player-card interactive">
          ${active ? this.renderAvatarHtml(active, 46) : ""}
          <div class="player-meta">
            <div class="player-turn-label">\u30BF\u30FC\u30F3 ${this.engine.getTurnCount()} \u30FB \u30B4\u30FC\u30EB\u6E08 ${finishedCount}/${players.length}\u4EBA</div>
            <div class="player-name-row">${active ? this.escapeHtml(active.name) : ""}</div>
            <div class="player-stats-row">
              <span>\u{1F4CD} ${active?.position ?? 0} / ${settings.tileCount}\u30DE\u30B9</span>
              <span>\u2B50 ${active?.points ?? 0} pt</span>
              <span>\u{1F3AF} \u30D4\u30C3\u30BF\u30EA:${settings.exactGoal ? "ON" : "OFF"}</span>
              ${remCatchUp > 0 ? `<span class="catchup-pill">\u26A1 \u8FFD\u3044\u3064\u304D\u6B8B${remCatchUp}\u56DE</span>` : ""}
            </div>
          </div>
        </div>

        <div class="hud-controls interactive">
          <button id="btn-cam-mode" class="btn btn-sm">${camMode === "follow" ? "\u{1F3A5} \u8996\u70B9: \u8FFD\u5F93" : "\u{1F5FA}\uFE0F \u8996\u70B9: \u5168\u4F53"}</button>
          <button id="btn-auto-roll" class="btn btn-sm ${autoMode !== "off" ? "btn-teal" : ""}">\u26A1 ${autoLabel}</button>
          <button id="btn-mute" class="btn btn-sm">${audio.isMuted() ? "\u{1F507} \u6D88\u97F3" : "\u{1F50A} \u97F3\u3042\u308A"}</button>
          <button id="btn-toggle-ranks" class="btn btn-sm">${this.showRankDrawer ? "\u9806\u4F4D\u8868\u3092\u9589\u3058\u308B" : "\u{1F3C6} \u9806\u4F4D\u8868"}</button>
          <button id="btn-midgame-join" class="btn btn-sm btn-teal" ${players.length >= 100 ? "disabled" : ""}>\u2795 \u9014\u4E2D\u53C2\u52A0</button>
          <button id="btn-open-setup" class="btn btn-sm">\u2699\uFE0F \u8A2D\u5B9A</button>
        </div>
      </div>

      ${banner ? `<div class="hud-banner-wrap">
              <div class="event-banner ${banner.tone}">
                <div class="event-banner-title">${this.escapeHtml(banner.title)}</div>
                <div class="event-banner-desc">${this.escapeHtml(banner.desc)}</div>
              </div>
            </div>` : ""}

      <div class="hud-middle">
        ${this.showRankDrawer ? `<div class="rank-drawer interactive">
                <div class="rank-drawer-head">
                  <span>\u{1F3C6} \u9806\u4F4D\u30FB\u9032\u884C\u72B6\u6CC1</span>
                  <span style="font-size:11px;color:#6e5544;">${players.length}\u4EBA</span>
                </div>
                <div class="rank-list">
                  ${sortedPlayers.map((p) => {
      const isCur = active && p.index === active.index;
      const pCatchUp = this.engine.getRemainingCatchUpRolls(p);
      return `<div class="rank-item ${isCur ? "active" : ""} ${p.finished ? "finished" : ""}">
                        <span class="rank-dot" style="background:${p.color};"></span>
                        <span class="rank-name">${p.finished ? `${p.rank}\u4F4D ` : ""}${this.escapeHtml(p.name)}</span>
                        ${pCatchUp > 0 ? `<span style="font-size:10px;font-weight:800;color:#197c69;">\u8FFD${pCatchUp}</span>` : ""}
                        <span class="rank-pos">${p.finished ? `${p.points}pt` : `${p.position}\u30DE\u30B9`}</span>
                      </div>`;
    }).join("")}
                </div>
              </div>` : ""}
      </div>

      <div class="hud-bottom">
        <div class="roll-dock interactive">
          <div class="dice-readout ${phase === "rolling_dice" ? "rolling" : ""}">
            <span>\u51FA\u76EE</span>
            <strong>${phase === "rolling_dice" ? "?" : lastRoll ?? "-"}</strong>
          </div>
          <button id="btn-roll-dice" class="btn btn-primary btn-lg" ${canRoll ? "" : "disabled"}>
            ${isBurst ? "\u26A1 \u9023\u7D9A\u30ED\u30FC\u30EB\u4E2D\u2026" : phase === "rolling_dice" ? "\u{1F3B2} \u30B5\u30A4\u30B3\u30ED\u56DE\u8EE2\u4E2D\u2026" : remCatchUp > 0 ? `\u{1F3B2} \u30B5\u30A4\u30B3\u30ED\u3092\u632F\u308B\uFF08\u6B8B${remCatchUp}\u56DE\uFF09` : "\u{1F3B2} \u30B5\u30A4\u30B3\u30ED\u3092\u632F\u308B"}
          </button>
          ${remCatchUp > 1 && canRoll ? `<button id="btn-catchup-burst" class="btn btn-teal btn-lg">\u23E9 \u9023\u7D9A\u3067\u8FFD\u3044\u3064\u304F (${remCatchUp}\u56DE)</button>` : ""}
          ${finishedCount > 0 ? '<button id="btn-finish-early" class="btn btn-gold">\u{1F3C6} \u7D50\u679C\u3092\u898B\u308B</button>' : ""}
        </div>
      </div>

      ${this.inGameModal === "join" ? this.renderMidGameJoinModalHtml() : ""}
      ${this.inGameModal === "settings" ? this.renderInGameSettingsModalHtml() : ""}
    `;
    this.root.querySelector("#btn-roll-dice")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      this.engine.rollDice();
    });
    this.root.querySelector("#btn-catchup-burst")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      this.engine.startCatchUpBurst();
    });
    this.root.querySelector("#btn-cam-mode")?.addEventListener("click", () => {
      audio.play("click");
      const next = this.scene3d.getCameraMode() === "follow" ? "overview" : "follow";
      this.scene3d.setCameraMode(next);
      this.renderPlaying();
    });
    this.root.querySelector("#btn-auto-roll")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      audio.play("click");
      this.engine.cycleAutoRollMode();
    });
    this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      audio.toggleMute();
      this.renderPlaying();
    });
    this.root.querySelector("#btn-toggle-ranks")?.addEventListener("click", () => {
      audio.play("click");
      this.showRankDrawer = !this.showRankDrawer;
      this.renderPlaying();
    });
    this.root.querySelector("#btn-midgame-join")?.addEventListener("click", () => {
      audio.play("click");
      this.openInGameModal("join");
    });
    this.root.querySelector("#btn-open-setup")?.addEventListener("click", () => {
      audio.play("click");
      this.openInGameModal("settings");
    });
    this.root.querySelector("#btn-finish-early")?.addEventListener("click", () => {
      audio.play("click");
      this.engine.finishEarlyAndShowResults();
    });
    if (this.inGameModal === "join") {
      this.bindMidGameJoinModal();
    } else if (this.inGameModal === "settings") {
      this.bindInGameSettingsModal();
    }
  }
  renderMidGameJoinModalHtml() {
    const players = this.engine.getPlayers();
    const settings = this.engine.getSettings();
    const draft = this.joinDraft || createPlayerConfig(players.length);
    const suggested = this.engine.getSuggestedJoinPositions();
    const maxTurns = this.engine.getMaxCurrentTurns();
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-shell">
          <div class="modal-header">
            <h3 class="modal-title">\u2795 \u9014\u4E2D\u53C2\u52A0\uFF08\u30D7\u30EC\u30A4\u30E4\u30FC\u8FFD\u52A0\uFF09</h3>
            <button id="btn-modal-close" class="btn btn-sm">\u2715 \u9589\u3058\u308B</button>
          </div>
          <div class="modal-body">
            <div class="section-card">
              <h3>1. \u53C2\u52A0\u8005\u306E\u30D7\u30ED\u30D5\u30A3\u30FC\u30EB</h3>
              <div class="player-edit-card" style="margin-top:0;">
                ${this.renderAvatarHtml(draft, 48)}
                <div class="player-edit-fields">
                  <div class="row-wrap" style="gap:6px;">
                    <span style="font-size:11px;font-weight:800;color:#6e5544;">#${players.length + 1}</span>
                    <input id="join-name-input" class="input-box ${this.joinFormError ? "invalid" : ""}" type="text" maxlength="20" placeholder="\u540D\u524D\uFF08\u5FC5\u9808\uFF09" value="${this.escapeAttr(draft.name)}" style="flex:1;min-width:120px;padding:6px 9px;font-size:13px;">
                  </div>
                  <div class="mini-tools">
                    <button id="join-color-btn" class="color-swatch" title="\u8272\u3092\u5909\u66F4" style="background:${draft.color};"></button>
                    <button id="join-icon-btn" class="btn btn-sm" style="padding:3px 7px;font-size:11px;">\u30A2\u30A4\u30B3\u30F3\u5909\u66F4</button>
                    <label class="file-label" title="\u753B\u50CF\u3092\u30A2\u30C3\u30D7\u30ED\u30FC\u30C9">
                      \u{1F4F7} \u753B\u50CF
                      <input id="join-file-input" type="file" accept="image/*">
                    </label>
                    ${draft.avatarDataUrl ? '<button id="join-clear-img" class="btn btn-sm" style="padding:3px 6px;font-size:11px;">\xD7</button>' : ""}
                  </div>
                </div>
              </div>
              ${this.joinFormError ? `<div class="validation-msg" style="margin-top:6px;">${this.escapeHtml(this.joinFormError)}</div>` : ""}
            </div>

            <div class="section-card">
              <h3>2. \u958B\u59CB\u4F4D\u7F6E\u3092\u9078\u629E</h3>
              <div class="choice-grid">
                <button class="choice-card join-pos-choice ${this.joinPosMode === "start" ? "selected" : ""}" data-mode="start">
                  <div class="choice-card-title">\u{1F3C1} \u6700\u521D\u304B\u3089\uFF080\u30DE\u30B9\u76EE\uFF09</div>
                  <div class="choice-card-sub">\u30B9\u30BF\u30FC\u30C8\u5730\u70B9\u304B\u3089\u51FA\u767A\u3057\u307E\u3059</div>
                </button>
                <button class="choice-card join-pos-choice ${this.joinPosMode === "tail" ? "selected" : ""}" data-mode="tail">
                  <div class="choice-card-title">\u{1F422} \u6700\u5F8C\u5C3E\u306B\u5408\u308F\u305B\u308B\uFF08${suggested.tail}\u30DE\u30B9\u76EE\uFF09</div>
                  <div class="choice-card-sub">\u672A\u30B4\u30FC\u30EB\u4E2D\u306E\u6700\u5F8C\u5C3E\u304B\u3089\u5408\u6D41\u3057\u307E\u3059</div>
                </button>
                <button class="choice-card join-pos-choice ${this.joinPosMode === "average" ? "selected" : ""}" data-mode="average">
                  <div class="choice-card-title">\u{1F4CA} \u5E73\u5747\u4F4D\u7F6E\u306B\u5408\u308F\u305B\u308B\uFF08${suggested.average}\u30DE\u30B9\u76EE\uFF09</div>
                  <div class="choice-card-sub">\u73FE\u5728\u306E\u5E73\u5747\u9032\u884C\u30DE\u30B9\u304B\u3089\u5408\u6D41\u3057\u307E\u3059</div>
                </button>
              </div>
            </div>

            <div class="section-card" style="margin-bottom:0;">
              <h3>3. \u9014\u4E2D\u53C2\u52A0\u6642\u306E\u30C0\u30A4\u30B9\u56DE\u6570\u5408\u308F\u305B</h3>
              <div class="toggle-row" style="padding:4px 0;">
                <div>
                  <div class="field-label">\u{1F3B2} \u4ED6\u306E\u53C2\u52A0\u8005\u3068\u540C\u3058\u56DE\u6570\u3060\u3051\u632F\u308C\u308B\u3088\u3046\u306B\u3059\u308B</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${settings.equalizeJoinRolls ? maxTurns > 0 ? `ON\uFF1A\u4ED6\u306E\u4EBA\u306E\u9032\u884C\u306B\u5408\u308F\u305B\u3066\u3001\u81EA\u5206\u306E\u756A\u306B\u6700\u5927 ${maxTurns} \u56DE\u5206\u307E\u3067\u9023\u7D9A\u3067\u30C0\u30A4\u30B9\u3092\u632F\u308C\u307E\u3059\u3002` : "ON\uFF1A\u307E\u3060\u8AB0\u3082\u632F\u3063\u3066\u3044\u306A\u3044\u305F\u3081\u3001\u901A\u5E38\u3069\u304A\u308A1\u56DE\u304B\u3089\u30B9\u30BF\u30FC\u30C8\u3057\u307E\u3059\u3002" : "OFF\uFF1A\u9014\u4E2D\u53C2\u52A0\u3057\u305F\u4EBA\u3082\u3001\u901A\u5E38\u3069\u304A\u308A1\u30BF\u30FC\u30F31\u56DE\u305A\u3064\u632F\u308A\u307E\u3059\u3002"}
                  </div>
                </div>
                <button id="join-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? "btn-teal" : ""}">
                  ${settings.equalizeJoinRolls ? "ON\uFF08\u56DE\u6570\u5408\u308F\u305B\uFF09" : "OFF\uFF081\u56DE\u305A\u3064\uFF09"}
                </button>
              </div>
              ${this.joinPosMode !== "start" && settings.equalizeJoinRolls && maxTurns > 0 ? '<div style="margin-top:6px;font-size:11px;font-weight:700;color:#b45309;">\u203B\u9014\u4E2D\u4F4D\u7F6E\u304B\u3089\u306E\u5408\u6D41\u3068\u56DE\u6570\u5408\u308F\u305B\u3092\u540C\u6642\u306BON\u306B\u3059\u308B\u3068\u6709\u5229\u306B\u306A\u308A\u3084\u3059\u3044\u305F\u3081\u3001\u5FC5\u8981\u306B\u5FDC\u3058\u3066OFF\u306B\u3067\u304D\u307E\u3059\u3002</div>' : ""}
            </div>
          </div>
          <div class="modal-footer">
            <button id="btn-join-cancel" class="btn">\u30AD\u30E3\u30F3\u30BB\u30EB</button>
            <button id="btn-join-confirm" class="btn btn-primary" ${players.length >= 100 ? "disabled" : ""}>\u2795 \u3053\u306E\u8A2D\u5B9A\u3067\u9014\u4E2D\u53C2\u52A0\u3059\u308B\uFF01</button>
          </div>
        </div>
      </div>
    `;
  }
  bindMidGameJoinModal() {
    const draft = this.joinDraft || createPlayerConfig(this.engine.getPlayers().length);
    this.joinDraft = draft;
    this.root.querySelector("#modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") {
        audio.play("click");
        this.closeInGameModal();
      }
    });
    this.root.querySelector("#btn-modal-close")?.addEventListener("click", () => {
      audio.play("click");
      this.closeInGameModal();
    });
    this.root.querySelector("#btn-join-cancel")?.addEventListener("click", () => {
      audio.play("click");
      this.closeInGameModal();
    });
    const nameInput = this.root.querySelector("#join-name-input");
    nameInput?.addEventListener("input", () => {
      draft.name = nameInput.value;
      const empty = !draft.name.trim();
      nameInput.classList.toggle("invalid", empty);
      this.joinFormError = empty ? "\u53C2\u52A0\u8005\u306E\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "";
    });
    this.root.querySelector("#join-color-btn")?.addEventListener("click", () => {
      audio.play("click");
      const idx = TOKEN_COLORS.indexOf(draft.color);
      draft.color = TOKEN_COLORS[(idx + 1) % TOKEN_COLORS.length];
      this.renderPlaying();
    });
    this.root.querySelector("#join-icon-btn")?.addEventListener("click", () => {
      audio.play("click");
      const idx = PRESET_AVATARS.findIndex((a) => a.id === draft.avatarPreset);
      draft.avatarPreset = PRESET_AVATARS[(idx + 1) % PRESET_AVATARS.length].id;
      draft.avatarDataUrl = null;
      this.renderPlaying();
    });
    const fileInput = this.root.querySelector("#join-file-input");
    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const dataUrl = await this.resizeUploadedAvatar(file);
      if (dataUrl) {
        draft.avatarDataUrl = dataUrl;
        this.renderPlaying();
      }
    });
    this.root.querySelector("#join-clear-img")?.addEventListener("click", () => {
      audio.play("click");
      draft.avatarDataUrl = null;
      this.renderPlaying();
    });
    this.root.querySelectorAll(".join-pos-choice").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.play("click");
        this.joinPosMode = btn.dataset.mode;
        this.renderPlaying();
      });
    });
    this.root.querySelector("#join-toggle-equalize")?.addEventListener("click", () => {
      audio.play("click");
      const cur = this.engine.getSettings().equalizeJoinRolls;
      this.engine.setEqualizeJoinRolls(!cur);
    });
    this.root.querySelector("#btn-join-confirm")?.addEventListener("click", () => {
      if (!draft.name.trim()) {
        this.joinFormError = "\u53C2\u52A0\u8005\u306E\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
        this.renderPlaying();
        return;
      }
      audio.play("good");
      const added = this.engine.addMidGamePlayer({ ...draft }, this.joinPosMode);
      if (added) {
        this.joinDraft = null;
        this.joinFormError = "";
        this.closeInGameModal();
      }
    });
  }
  renderInGameSettingsModalHtml() {
    const settings = this.engine.getSettings();
    const players = this.engine.getPlayers();
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-shell">
          <div class="modal-header">
            <h3 class="modal-title">\u2699\uFE0F \u30B2\u30FC\u30E0\u5185\u8A2D\u5B9A</h3>
            <button id="btn-modal-close" class="btn btn-sm">\u2715 \u9589\u3058\u308B</button>
          </div>
          <div class="modal-body">
            <div class="section-card">
              <h3>\u9032\u884C\u4E2D\u30B2\u30FC\u30E0\u306E\u30EB\u30FC\u30EB\u8A2D\u5B9A</h3>
              <div class="toggle-row">
                <div>
                  <div class="field-label">\u{1F3B2} \u9014\u4E2D\u53C2\u52A0\u6642\u306E\u30C0\u30A4\u30B9\u56DE\u6570\u5408\u308F\u305B</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${settings.equalizeJoinRolls ? "ON\uFF1A\u9014\u4E2D\u53C2\u52A0\u3057\u305F\u4EBA\u306F\u4ED6\u306E\u53C2\u52A0\u8005\u3068\u540C\u3058\u56DE\u6570\u307E\u3067\u9023\u7D9A\u3067\u632F\u308C\u307E\u3059\u3002" : "OFF\uFF1A\u9014\u4E2D\u53C2\u52A0\u3057\u305F\u4EBA\u3082\u901A\u5E38\u3069\u304A\u308A1\u30BF\u30FC\u30F31\u56DE\u305A\u3064\u632F\u308A\u307E\u3059\u3002"}
                  </div>
                </div>
                <button id="ingame-toggle-equalize" class="btn switch-btn ${settings.equalizeJoinRolls ? "btn-teal" : ""}">
                  ${settings.equalizeJoinRolls ? "ON\uFF08\u56DE\u6570\u5408\u308F\u305B\uFF09" : "OFF\uFF081\u56DE\u305A\u3064\uFF09"}
                </button>
              </div>
              <div class="toggle-row" style="border-top:1px dashed #e6d1b1;padding-top:10px;">
                <div>
                  <div class="field-label">\u{1F3AF} \u30D4\u30C3\u30BF\u30EA\u30B4\u30FC\u30EB\u8A2D\u5B9A</div>
                  <div style="font-size:12px;color:#6e5544;">
                    ${settings.exactGoal ? "ON\uFF1A\u30B4\u30FC\u30EB\u306B\u30D4\u30C3\u30BF\u30EA\u6B62\u307E\u3089\u306A\u3044\u3068\u4F59\u3063\u305F\u6570\u3060\u3051\u623B\u308A\u307E\u3059\u3002" : "OFF\uFF1A\u30B4\u30FC\u30EB\u4EE5\u4E0A\u306E\u76EE\u304C\u51FA\u308C\u3070\u305D\u306E\u307E\u307E\u30B4\u30FC\u30EB\u306B\u306A\u308A\u307E\u3059\u3002"}
                  </div>
                </div>
                <button id="ingame-toggle-exact" class="btn switch-btn ${settings.exactGoal ? "btn-teal" : ""}">
                  ${settings.exactGoal ? "ON\uFF08\u30D4\u30C3\u30BF\u30EA\uFF09" : "OFF\uFF08\u901A\u5E38\uFF09"}
                </button>
              </div>
            </div>

            <div class="section-card" style="margin-bottom:0;">
              <h3>\u9014\u4E2D\u53C2\u52A0\u30FB\u30B2\u30FC\u30E0\u7BA1\u7406</h3>
              <div style="font-size:12px;color:#6e5544;margin-bottom:10px;">
                \u73FE\u5728 ${players.length}\u4EBA / ${settings.tileCount}\u30DE\u30B9 \u30FB \u30BF\u30FC\u30F3 ${this.engine.getTurnCount()}
              </div>
              <div class="row-wrap">
                <button id="btn-settings-open-join" class="btn btn-teal" ${players.length >= 100 ? "disabled" : ""}>\u2795 \u9014\u4E2D\u53C2\u52A0\uFF08\u30D7\u30EC\u30A4\u30E4\u30FC\u8FFD\u52A0\uFF09</button>
                <button id="btn-settings-full-setup" class="btn btn-gold">\u{1F527} \u8A73\u7D30\u8A2D\u5B9A\u3078\uFF08\u6700\u521D\u304B\u3089\u3084\u308A\u76F4\u3059\uFF09</button>
                <button id="btn-settings-title" class="btn">\u{1F3E0} \u30BF\u30A4\u30C8\u30EB\u3078\u623B\u308B</button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button id="btn-settings-resume" class="btn btn-primary">\u{1F3B2} \u30B2\u30FC\u30E0\u306B\u623B\u308B</button>
          </div>
        </div>
      </div>
    `;
  }
  bindInGameSettingsModal() {
    this.root.querySelector("#modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") {
        audio.play("click");
        this.closeInGameModal();
      }
    });
    this.root.querySelector("#btn-modal-close")?.addEventListener("click", () => {
      audio.play("click");
      this.closeInGameModal();
    });
    this.root.querySelector("#btn-settings-resume")?.addEventListener("click", () => {
      audio.play("click");
      this.closeInGameModal();
    });
    this.root.querySelector("#ingame-toggle-equalize")?.addEventListener("click", () => {
      audio.play("click");
      const cur = this.engine.getSettings().equalizeJoinRolls;
      this.engine.setEqualizeJoinRolls(!cur);
    });
    this.root.querySelector("#ingame-toggle-exact")?.addEventListener("click", () => {
      audio.play("click");
      const cur = this.engine.getSettings().exactGoal;
      this.engine.setExactGoal(!cur);
    });
    this.root.querySelector("#btn-settings-open-join")?.addEventListener("click", () => {
      audio.play("click");
      this.openInGameModal("join");
    });
    this.root.querySelector("#btn-settings-full-setup")?.addEventListener("click", () => {
      audio.play("click");
      this.inGameModal = null;
      this.engine.resume();
      this.engine.setScreen("setup");
    });
    this.root.querySelector("#btn-settings-title")?.addEventListener("click", () => {
      audio.play("click");
      this.inGameModal = null;
      this.engine.resume();
      this.engine.setScreen("title");
    });
  }
  renderGameOver() {
    const players = [...this.engine.getPlayers()].sort((a, b) => {
      if (a.finished && b.finished) return (a.rank || 999) - (b.rank || 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (b.points !== a.points) return b.points - a.points;
      return b.position - a.position;
    });
    const top3 = players.slice(0, 3);
    this.root.innerHTML = `
      <div class="results-shell">
        <div class="results-head">
          <h2>\u{1F3C6} \u6700\u7D42\u7D50\u679C\u767A\u8868\uFF01</h2>
        </div>
        <div class="podium-row">
          ${top3.map(
      (p, i) => `<div class="podium-card ${i === 0 ? "rank-1" : ""}">
                <div style="font-size:20px;font-weight:800;margin-bottom:6px;">
                  ${i === 0 ? "\u{1F947} 1\u4F4D" : i === 1 ? "\u{1F948} 2\u4F4D" : "\u{1F949} 3\u4F4D"}
                </div>
                <div style="display:flex;justify-content:center;margin-bottom:6px;">
                  ${this.renderAvatarHtml(p, 52)}
                </div>
                <div style="font-weight:800;font-size:15px;">${this.escapeHtml(p.name)}</div>
                <div style="font-size:16px;font-weight:800;color:#c4412f;margin-top:4px;">${p.points} pt</div>
                <div style="font-size:11px;color:#6e5544;">\u30B4\u30FC\u30EB\u9806\u4F4D: ${p.rank ? `${p.rank}\u4F4D` : "\u672A\u5230\u9054"}</div>
              </div>`
    ).join("")}
        </div>
        <div class="results-table-wrap">
          <table class="results-table">
            <thead>
              <tr>
                <th>\u9806\u4F4D</th>
                <th>\u53C2\u52A0\u8005</th>
                <th>\u30B4\u30FC\u30EB\u9806</th>
                <th>\u9806\u4F4Dpt</th>
                <th>\u30DE\u30B9pt</th>
                <th>\u5408\u8A08pt</th>
              </tr>
            </thead>
            <tbody>
              ${players.map(
      (p, i) => `<tr>
                    <td><strong>${i + 1}\u4F4D</strong></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        ${this.renderAvatarHtml(p, 28)}
                        <span>${this.escapeHtml(p.name)}</span>
                      </div>
                    </td>
                    <td>${p.rank ? `${p.rank}\u4F4D` : `\u672A\u30B4\u30FC\u30EB (${p.position}\u30DE\u30B9)`}</td>
                    <td>${p.rankPoints} pt</td>
                    <td>${p.tileBonusPoints >= 0 ? `+${p.tileBonusPoints}` : p.tileBonusPoints} pt</td>
                    <td><strong>${p.points} pt</strong></td>
                  </tr>`
    ).join("")}
            </tbody>
          </table>
        </div>
        <div class="results-foot">
          <button id="btn-replay-same" class="btn btn-primary">\u{1F3B2} \u540C\u3058\u8A2D\u5B9A\u3067\u3082\u3046\u4E00\u5EA6</button>
          <button id="btn-results-setup" class="btn btn-gold">\u2699\uFE0F \u8A2D\u5B9A\u3092\u5909\u66F4\u3059\u308B</button>
          <button id="btn-results-title" class="btn">\u30BF\u30A4\u30C8\u30EB\u3078</button>
        </div>
      </div>
    `;
    this.root.querySelector("#btn-replay-same")?.addEventListener("click", () => {
      audio.play("click");
      this.engine.startMatch();
    });
    this.root.querySelector("#btn-results-setup")?.addEventListener("click", () => {
      audio.play("click");
      this.engine.setScreen("setup");
    });
    this.root.querySelector("#btn-results-title")?.addEventListener("click", () => {
      audio.play("click");
      this.engine.setScreen("title");
    });
  }
  getInvalidPlayerIndices(settings) {
    const res = [];
    for (let i = 0; i < settings.playerCount; i++) {
      if (!settings.players[i]?.name?.trim()) {
        res.push(i);
      }
    }
    return res;
  }
  refreshSetupValidationFooter() {
    const settings = this.engine.getSettings();
    const invalidIndices = this.getInvalidPlayerIndices(settings);
    const msgEl = this.root.querySelector("#setup-validation");
    const launchBtn = this.root.querySelector("#btn-setup-launch");
    if (msgEl) {
      if (invalidIndices.length > 0) {
        msgEl.className = "validation-msg";
        msgEl.textContent = `\u26A0 \u672A\u5165\u529B\u306E\u53C2\u52A0\u8005\u540D\u304C\u3042\u308A\u307E\u3059\uFF08\u540D\u524D\u306F\u5FC5\u9808\u3067\u3059\uFF1A${invalidIndices.slice(0, 5).map((i) => `#${i + 1}`).join(", ")}${invalidIndices.length > 5 ? "\u2026" : ""}\uFF09`;
      } else {
        msgEl.className = "";
        msgEl.setAttribute("style", "font-size:13px;font-weight:700;color:#197c69;");
        msgEl.textContent = `\u2713 \u6E96\u5099OK\uFF01\uFF08${settings.playerCount}\u4EBA / ${settings.tileCount}\u30DE\u30B9 / \u30D4\u30C3\u30BF\u30EA:${settings.exactGoal ? "ON" : "OFF"} / \u56DE\u6570\u5408\u308F\u305B:${settings.equalizeJoinRolls ? "ON" : "OFF"}\uFF09`;
      }
    }
    if (launchBtn) {
      launchBtn.disabled = invalidIndices.length > 0;
    }
  }
  renderAvatarHtml(p, sizePx) {
    const preset = PRESET_AVATARS.find((a) => a.id === p.avatarPreset) || PRESET_AVATARS[0];
    if (p.avatarDataUrl) {
      return `<div class="avatar-circle" style="width:${sizePx}px;height:${sizePx}px;border-color:${p.color};">
        <img src="${this.escapeAttr(p.avatarDataUrl)}" alt="">
      </div>`;
    }
    const fontSize = Math.round(sizePx * 0.5);
    return `<div class="avatar-circle" style="width:${sizePx}px;height:${sizePx}px;background:${p.color};color:#fff;font-size:${fontSize}px;">
      ${preset.symbol}
    </div>`;
  }
  async resizeUploadedAvatar(file) {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("load failed"));
        img.src = url;
      });
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext("2d");
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) * 0.5;
      const sy = (img.height - minSide) * 0.5;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 96, 96);
      return canvas.toDataURL("image/jpeg", 0.8);
    } catch {
      return null;
    }
  }
  escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  escapeAttr(str) {
    return this.escapeHtml(str).replace(/'/g, "&#39;");
  }
};

// src/main.ts
async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  const uiRoot = document.getElementById("ui-root");
  const scene3d = new SugorokuScene3D(canvas);
  const initialSettings = createDefaultSettings();
  let ui;
  const engine = new SugorokuEngine(scene3d, initialSettings, () => {
    ui?.render();
  });
  ui = new SugorokuUI(uiRoot, engine, scene3d);
  const syncWindowGame = () => {
    const active = engine.getActivePlayer();
    window.game = {
      state: {
        screen: engine.getScreen(),
        score: active?.points ?? 0,
        lives: engine.getSettings().playerCount,
        player: active ? {
          index: active.index,
          name: active.name,
          position: active.position,
          points: active.points
        } : null,
        turnPhase: engine.getTurnPhase(),
        tileCount: engine.getSettings().tileCount,
        playerCount: engine.getSettings().playerCount,
        finishedCount: engine.getFinishedCount(),
        lastRoll: engine.getLastRoll(),
        exactGoal: engine.getSettings().exactGoal,
        equalizeJoinRolls: engine.getSettings().equalizeJoinRolls,
        remainingCatchUpRolls: active ? engine.getRemainingCatchUpRolls(active) : 0
      },
      sim(seconds) {
        engine.sim(seconds);
        syncWindowGame();
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      rollDice() {
        engine.rollDice();
        syncWindowGame();
      }
    };
  };
  syncWindowGame();
  ui.render();
  window.addEventListener("keydown", (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (engine.getScreen() === "playing") {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        audio.unlockAndStartBgm();
        engine.rollDice();
      } else if (e.code === "KeyC") {
        const next = scene3d.getCameraMode() === "follow" ? "overview" : "follow";
        scene3d.setCameraMode(next);
        ui.render();
      }
    }
  });
  void (async () => {
    await scene3d.loadAssets();
    engine.rebuildBoardPreview();
    engine.resetMatch(false);
    try {
      const [customEvents, saved] = await Promise.all([loadCustomEvents(), loadSavedSettings()]);
      if (customEvents.length > 0) {
        engine.setCustomEvents(customEvents);
      }
      if (saved && engine.getScreen() === "title") {
        const merged = {
          ...initialSettings,
          ...saved,
          playerCount: Math.max(2, Math.min(100, Number(saved.playerCount) || initialSettings.playerCount)),
          tileCount: Math.max(10, Math.min(100, Number(saved.tileCount) || initialSettings.tileCount)),
          exactGoal: typeof saved.exactGoal === "boolean" ? saved.exactGoal : initialSettings.exactGoal,
          equalizeJoinRolls: typeof saved.equalizeJoinRolls === "boolean" ? saved.equalizeJoinRolls : initialSettings.equalizeJoinRolls,
          players: Array.isArray(saved.players) && saved.players.length >= 2 ? saved.players : initialSettings.players
        };
        while (merged.players.length < merged.playerCount) {
          merged.players.push(createPlayerConfig(merged.players.length));
        }
        engine.updateSettings(merged);
      }
    } catch {
    }
    ui.render();
  })();
  const timer = new THREE3.Timer();
  const animate = (time) => {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    engine.step(dt, false);
    syncWindowGame();
    scene3d.render();
  };
  requestAnimationFrame(animate);
}
void bootstrap();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb25zdGFudHMudHMiLCAiLi4vc3JjL3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZTNkLnRzIiwgIi4uL3NyYy9ib2FyZExheW91dC50cyIsICIuLi9zcmMvc3Vnb3Jva3VFbmdpbmUudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKiFcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIHRoZSBnbG9iYWwgY29udHJvbGxlci4gQWxsIGNvbnRhaW5lZCBtZXRob2RzIGFuZCBwcm9wZXJ0aWVzIGFwcGx5XG4gICAqIHRvIGFsbCBzb3VuZHMgdGhhdCBhcmUgY3VycmVudGx5IHBsYXlpbmcgb3Igd2lsbCBiZSBpbiB0aGUgZnV0dXJlLlxuICAgKi9cbiAgdmFyIEhvd2xlckdsb2JhbCA9IGZ1bmN0aW9uKCkge1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIENyZWF0ZSBhIGdsb2JhbCBJRCBjb3VudGVyLlxuICAgICAgc2VsZi5fY291bnRlciA9IDEwMDA7XG5cbiAgICAgIC8vIFBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cy5cbiAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sID0gW107XG4gICAgICBzZWxmLmh0bWw1UG9vbFNpemUgPSAxMDtcblxuICAgICAgLy8gSW50ZXJuYWwgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHt9O1xuICAgICAgc2VsZi5faG93bHMgPSBbXTtcbiAgICAgIHNlbGYuX211dGVkID0gZmFsc2U7XG4gICAgICBzZWxmLl92b2x1bWUgPSAxO1xuICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXl0aHJvdWdoJztcbiAgICAgIHNlbGYuX25hdmlnYXRvciA9ICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubmF2aWdhdG9yKSA/IHdpbmRvdy5uYXZpZ2F0b3IgOiBudWxsO1xuXG4gICAgICAvLyBQdWJsaWMgcHJvcGVydGllcy5cbiAgICAgIHNlbGYubWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBzZWxmLm5vQXVkaW8gPSBmYWxzZTtcbiAgICAgIHNlbGYudXNpbmdXZWJBdWRpbyA9IHRydWU7XG4gICAgICBzZWxmLmF1dG9TdXNwZW5kID0gdHJ1ZTtcbiAgICAgIHNlbGYuY3R4ID0gbnVsbDtcblxuICAgICAgLy8gU2V0IHRvIGZhbHNlIHRvIGRpc2FibGUgdGhlIGF1dG8gYXVkaW8gdW5sb2NrZXIuXG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSB0cnVlO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgIHNlbGYuX3NldHVwKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBnbG9iYWwgdm9sdW1lIGZvciBhbGwgc291bmRzLlxuICAgICAqIEBwYXJhbSAge0Zsb2F0fSB2b2wgVm9sdW1lIGZyb20gMC4wIHRvIDEuMC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXIvRmxvYXR9ICAgICBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbih2b2wpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2b2wgPSBwYXJzZUZsb2F0KHZvbCk7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgIC8vIERvbid0IHVwZGF0ZSBhbnkgb2YgdGhlIG5vZGVzIGlmIHdlIGFyZSBtdXRlZC5cbiAgICAgICAgaWYgKHNlbGYuX211dGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHVzaW5nIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIGFkanVzdCB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBjaGFuZ2Ugdm9sdW1lIGZvciBhbGwgSFRNTDUgYXVkaW8gbm9kZXMuXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hhbmdlIHRoZSB2b2x1bWVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIHZvbDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgbXV0aW5nIGFuZCB1bm11dGluZyBnbG9iYWxseS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBJcyBtdXRlZCBvciBub3QuXG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAvLyBXaXRoIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIG11dGUgdGhlIG1hc3RlciBnYWluLlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzZWxmLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYW5kIG11dGUgYWxsIEhUTUw1IEF1ZGlvIG5vZGVzLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgbWFyayB0aGUgYXVkaW8gbm9kZSBhcyBtdXRlZC5cbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IChtdXRlZCkgPyB0cnVlIDogc291bmQuX211dGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIHN0b3BwaW5nIGFsbCBzb3VuZHMgZ2xvYmFsbHkuXG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCBzdG9wIHRoZW0uXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0uc3RvcCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IGFsbCBjdXJyZW50bHkgbG9hZGVkIEhvd2wgb2JqZWN0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB0byBtYWtlIHN1cmUgaXQgaXMgZnVsbHkgcmVzZXQuXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvICYmIHNlbGYuY3R4ICYmIHR5cGVvZiBzZWxmLmN0eC5jbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHguY2xvc2UoKTtcbiAgICAgICAgc2VsZi5jdHggPSBudWxsO1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGNvZGVjIHN1cHBvcnQgb2Ygc3BlY2lmaWMgZXh0ZW5zaW9uLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXh0IEF1ZGlvIGZpbGUgZXh0ZW50aW9uLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59XG4gICAgICovXG4gICAgY29kZWNzOiBmdW5jdGlvbihleHQpIHtcbiAgICAgIHJldHVybiAodGhpcyB8fCBIb3dsZXIpLl9jb2RlY3NbZXh0LnJlcGxhY2UoL154LS8sICcnKV07XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldHVwIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBLZWVwcyB0cmFjayBvZiB0aGUgc3VzcGVuZC9yZXN1bWUgc3RhdGUgb2YgdGhlIEF1ZGlvQ29udGV4dC5cbiAgICAgIHNlbGYuc3RhdGUgPSBzZWxmLmN0eCA/IHNlbGYuY3R4LnN0YXRlIHx8ICdzdXNwZW5kZWQnIDogJ3N1c3BlbmRlZCc7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgYmVnaW4gdGhlIDMwLXNlY29uZCBzdXNwZW5kIHByb2Nlc3NcbiAgICAgIHNlbGYuX2F1dG9TdXNwZW5kKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGF1ZGlvIGlzIGF2YWlsYWJsZS5cbiAgICAgIGlmICghc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIE5vIGF1ZGlvIGlzIGF2YWlsYWJsZSBvbiB0aGlzIHN5c3RlbSBpZiBub0F1ZGlvIGlzIHNldCB0byB0cnVlLlxuICAgICAgICBpZiAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgY2FucGxheXRocm91Z2ggZXZlbnQgaXMgYXZhaWxhYmxlLlxuICAgICAgICAgICAgaWYgKHR5cGVvZiB0ZXN0Lm9uY2FucGxheXRocm91Z2ggPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVGVzdCB0byBtYWtlIHN1cmUgYXVkaW8gaXNuJ3QgZGlzYWJsZWQgaW4gSW50ZXJuZXQgRXhwbG9yZXIuXG4gICAgICB0cnkge1xuICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuICAgICAgICBpZiAodGVzdC5tdXRlZCkge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2ggKGUpIHt9XG5cbiAgICAgIC8vIENoZWNrIGZvciBzdXBwb3J0ZWQgY29kZWNzLlxuICAgICAgaWYgKCFzZWxmLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fc2V0dXBDb2RlY3MoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBicm93c2VyIHN1cHBvcnQgZm9yIHZhcmlvdXMgY29kZWNzIGFuZCBjYWNoZSB0aGUgcmVzdWx0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwQ29kZWNzOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2YXIgYXVkaW9UZXN0ID0gbnVsbDtcblxuICAgICAgLy8gTXVzdCB3cmFwIGluIGEgdHJ5L2NhdGNoIGJlY2F1c2UgSUUxMSBpbiBzZXJ2ZXIgbW9kZSB0aHJvd3MgYW4gZXJyb3IuXG4gICAgICB0cnkge1xuICAgICAgICBhdWRpb1Rlc3QgPSAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykgPyBuZXcgQXVkaW8oKSA6IG51bGw7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmICghYXVkaW9UZXN0IHx8IHR5cGVvZiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHZhciBtcGVnVGVzdCA9IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXBlZzsnKS5yZXBsYWNlKC9ebm8kLywgJycpO1xuXG4gICAgICAvLyBPcGVyYSB2ZXJzaW9uIDwzMyBoYXMgbWl4ZWQgTVAzIHN1cHBvcnQsIHNvIHdlIG5lZWQgdG8gY2hlY2sgZm9yIGFuZCBibG9jayBpdC5cbiAgICAgIHZhciB1YSA9IHNlbGYuX25hdmlnYXRvciA/IHNlbGYuX25hdmlnYXRvci51c2VyQWdlbnQgOiAnJztcbiAgICAgIHZhciBjaGVja09wZXJhID0gdWEubWF0Y2goL09QUlxcLyhcXGQrKS9nKTtcbiAgICAgIHZhciBpc09sZE9wZXJhID0gKGNoZWNrT3BlcmEgJiYgcGFyc2VJbnQoY2hlY2tPcGVyYVswXS5zcGxpdCgnLycpWzFdLCAxMCkgPCAzMyk7XG4gICAgICB2YXIgY2hlY2tTYWZhcmkgPSB1YS5pbmRleE9mKCdTYWZhcmknKSAhPT0gLTEgJiYgdWEuaW5kZXhPZignQ2hyb21lJykgPT09IC0xO1xuICAgICAgdmFyIHNhZmFyaVZlcnNpb24gPSB1YS5tYXRjaCgvVmVyc2lvblxcLyguKj8pIC8pO1xuICAgICAgdmFyIGlzT2xkU2FmYXJpID0gKGNoZWNrU2FmYXJpICYmIHNhZmFyaVZlcnNpb24gJiYgcGFyc2VJbnQoc2FmYXJpVmVyc2lvblsxXSwgMTApIDwgMTUpO1xuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7XG4gICAgICAgIG1wMzogISEoIWlzT2xkT3BlcmEgJiYgKG1wZWdUZXN0IHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXAzOycpLnJlcGxhY2UoL15ubyQvLCAnJykpKSxcbiAgICAgICAgbXBlZzogISFtcGVnVGVzdCxcbiAgICAgICAgb3B1czogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwib3B1c1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dnOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nYTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3YXY6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2OyBjb2RlY3M9XCIxXCInKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdicpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBhYWM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgY2FmOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1jYWY7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRhOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGI6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG1wNDogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW1wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2ViYTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgd2VibTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgZG9sYnk6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7IGNvZGVjcz1cImVjLTNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGZsYWM6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1mbGFjOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vZmxhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKVxuICAgICAgfTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNvbWUgYnJvd3NlcnMvZGV2aWNlcyB3aWxsIG9ubHkgYWxsb3cgYXVkaW8gdG8gYmUgcGxheWVkIGFmdGVyIGEgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBBdHRlbXB0IHRvIGF1dG9tYXRpY2FsbHkgdW5sb2NrIGF1ZGlvIG9uIHRoZSBmaXJzdCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIENvbmNlcHQgZnJvbTogaHR0cDovL3BhdWxiYWthdXMuY29tL3R1dG9yaWFscy9odG1sNS93ZWItYXVkaW8tb24taW9zL1xuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfdW5sb2NrQXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gT25seSBydW4gdGhpcyBpZiBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkIGFuZCBpdCBoYXNuJ3QgYWxyZWFkeSBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKHNlbGYuX2F1ZGlvVW5sb2NrZWQgfHwgIXNlbGYuY3R4KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNvbWUgbW9iaWxlIGRldmljZXMvcGxhdGZvcm1zIGhhdmUgZGlzdG9ydGlvbiBpc3N1ZXMgd2hlbiBvcGVuaW5nL2Nsb3NpbmcgdGFicyBhbmQvb3Igd2ViIHZpZXdzLlxuICAgICAgLy8gQnVncyBpbiB0aGUgYnJvd3NlciAoZXNwZWNpYWxseSBNb2JpbGUgU2FmYXJpKSBjYW4gY2F1c2UgdGhlIHNhbXBsZVJhdGUgdG8gY2hhbmdlIGZyb20gNDQxMDAgdG8gNDgwMDAuXG4gICAgICAvLyBCeSBjYWxsaW5nIEhvd2xlci51bmxvYWQoKSwgd2UgY3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB3aXRoIHRoZSBjb3JyZWN0IHNhbXBsZVJhdGUuXG4gICAgICBpZiAoIXNlbGYuX21vYmlsZVVubG9hZGVkICYmIHNlbGYuY3R4LnNhbXBsZVJhdGUgIT09IDQ0MTAwKSB7XG4gICAgICAgIHNlbGYuX21vYmlsZVVubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NyYXRjaCBidWZmZXIgZm9yIGVuYWJsaW5nIGlPUyB0byBkaXNwb3NlIG9mIHdlYiBhdWRpbyBidWZmZXJzIGNvcnJlY3RseSwgYXMgcGVyOlxuICAgICAgLy8gaHR0cDovL3N0YWNrb3ZlcmZsb3cuY29tL3F1ZXN0aW9ucy8yNDExOTY4NFxuICAgICAgc2VsZi5fc2NyYXRjaEJ1ZmZlciA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlcigxLCAxLCAyMjA1MCk7XG5cbiAgICAgIC8vIENhbGwgdGhpcyBtZXRob2Qgb24gdG91Y2ggc3RhcnQgdG8gY3JlYXRlIGFuZCBwbGF5IGEgYnVmZmVyLFxuICAgICAgLy8gdGhlbiBjaGVjayBpZiB0aGUgYXVkaW8gYWN0dWFsbHkgcGxheWVkIHRvIGRldGVybWluZSBpZlxuICAgICAgLy8gYXVkaW8gaGFzIG5vdyBiZWVuIHVubG9ja2VkIG9uIGlPUywgQW5kcm9pZCwgZXRjLlxuICAgICAgdmFyIHVubG9jayA9IGZ1bmN0aW9uKGUpIHtcbiAgICAgICAgLy8gQ3JlYXRlIGEgcG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzIHRoYXQgY2FuXG4gICAgICAgIC8vIGJlIHVzZWQgZm9yIHBsYXlpbmcgc291bmRzIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi4gSFRNTDVcbiAgICAgICAgLy8gQXVkaW8gb2JqZWN0cyBtdXN0IGJlIGluZGl2aWR1YWxseSB1bmxvY2tlZCwgYXMgb3Bwb3NlZFxuICAgICAgICAvLyB0byB0aGUgV2ViQXVkaW8gQVBJIHdoaWNoIG9ubHkgbmVlZHMgYSBzaW5nbGUgYWN0aXZhdGlvbi5cbiAgICAgICAgLy8gVGhpcyBtdXN0IG9jY3VyIGJlZm9yZSBXZWJBdWRpbyBzZXR1cCBvciB0aGUgc291cmNlLm9uZW5kZWRcbiAgICAgICAgLy8gZXZlbnQgd2lsbCBub3QgZmlyZS5cbiAgICAgICAgd2hpbGUgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCA8IHNlbGYuaHRtbDVQb29sU2l6ZSkge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgYXVkaW9Ob2RlID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIE1hcmsgdGhpcyBBdWRpbyBvYmplY3QgYXMgdW5sb2NrZWQgdG8gZW5zdXJlIGl0IGNhbiBnZXQgcmV0dXJuZWRcbiAgICAgICAgICAgIC8vIHRvIHRoZSB1bmxvY2tlZCBwb29sIHdoZW4gcmVsZWFzZWQuXG4gICAgICAgICAgICBhdWRpb05vZGUuX3VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgICAgLy8gQWRkIHRoZSBhdWRpbyBub2RlIHRvIHRoZSBwb29sLlxuICAgICAgICAgICAgc2VsZi5fcmVsZWFzZUh0bWw1QXVkaW8oYXVkaW9Ob2RlKTtcbiAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFueSBhc3NpZ25lZCBhdWRpbyBub2RlcyBhbmQgdW5sb2NrIHRoZW0uXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgdW5sb2NrIHRoZSBhdWRpbyBub2Rlcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUuX3VubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5sb2FkKCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXggQW5kcm9pZCBjYW4gbm90IHBsYXkgaW4gc3VzcGVuZCBzdGF0ZS5cbiAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhbiBlbXB0eSBidWZmZXIuXG4gICAgICAgIHZhciBzb3VyY2UgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IHNlbGYuX3NjcmF0Y2hCdWZmZXI7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KHNlbGYuY3R4LmRlc3RpbmF0aW9uKTtcblxuICAgICAgICAvLyBQbGF5IHRoZSBlbXB0eSBidWZmZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNvdXJjZS5ub3RlT24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291cmNlLnN0YXJ0KDApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2FsbGluZyByZXN1bWUoKSBvbiBhIHN0YWNrIGluaXRpYXRlZCBieSB1c2VyIGdlc3R1cmUgaXMgd2hhdCBhY3R1YWxseSB1bmxvY2tzIHRoZSBhdWRpbyBvbiBBbmRyb2lkIENocm9tZSA+PSA1NS5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldHVwIGEgdGltZW91dCB0byBjaGVjayB0aGF0IHdlIGFyZSB1bmxvY2tlZCBvbiB0aGUgbmV4dCBldmVudCBsb29wLlxuICAgICAgICBzb3VyY2Uub25lbmRlZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNvdXJjZS5kaXNjb25uZWN0KDApO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSB1bmxvY2tlZCBzdGF0ZSBhbmQgcHJldmVudCB0aGlzIGNoZWNrIGZyb20gaGFwcGVuaW5nIGFnYWluLlxuICAgICAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIHRoZSB0b3VjaCBzdGFydCBsaXN0ZW5lci5cbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICAgICAgLy8gTGV0IGFsbCBzb3VuZHMga25vdyB0aGF0IGF1ZGlvIGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3VubG9jaycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGEgdG91Y2ggc3RhcnQgbGlzdGVuZXIgdG8gYXR0ZW1wdCBhbiB1bmxvY2sgaW4uXG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFuIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLiBJZiBub25lIGFyZSBsZWZ0LFxuICAgICAqIHJldHVybiBhIG5ldyBBdWRpbyBvYmplY3QgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgKiBAcmV0dXJuIHtBdWRpb30gSFRNTDUgQXVkaW8gb2JqZWN0LlxuICAgICAqL1xuICAgIF9vYnRhaW5IdG1sNUF1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIFJldHVybiB0aGUgbmV4dCBvYmplY3QgZnJvbSB0aGUgcG9vbCBpZiBvbmUgZXhpc3RzLlxuICAgICAgaWYgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCkge1xuICAgICAgICByZXR1cm4gc2VsZi5faHRtbDVBdWRpb1Bvb2wucG9wKCk7XG4gICAgICB9XG5cbiAgICAgIC8vLkNoZWNrIGlmIHRoZSBhdWRpbyBpcyBsb2NrZWQgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgIHZhciB0ZXN0UGxheSA9IG5ldyBBdWRpbygpLnBsYXkoKTtcbiAgICAgIGlmICh0ZXN0UGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHRlc3RQbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgdGVzdFBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgdGVzdFBsYXkuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdIVE1MNSBBdWRpbyBwb29sIGV4aGF1c3RlZCwgcmV0dXJuaW5nIHBvdGVudGlhbGx5IGxvY2tlZCBhdWRpbyBvYmplY3QuJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gbmV3IEF1ZGlvKCk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBhY3RpdmF0ZWQgSFRNTDUgQXVkaW8gb2JqZWN0IHRvIHRoZSBwb29sLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfcmVsZWFzZUh0bWw1QXVkaW86IGZ1bmN0aW9uKGF1ZGlvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBEb24ndCBhZGQgYXVkaW8gdG8gdGhlIHBvb2wgaWYgd2UgZG9uJ3Qga25vdyBpZiBpdCBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChhdWRpby5fdW5sb2NrZWQpIHtcbiAgICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wucHVzaChhdWRpbyk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHN1c3BlbmQgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgYWZ0ZXIgbm8gc291bmQgaGFzIHBsYXllZCBmb3IgMzAgc2Vjb25kcy5cbiAgICAgKiBUaGlzIHNhdmVzIHByb2Nlc3NpbmcvZW5lcmd5IGFuZCBmaXhlcyB2YXJpb3VzIGJyb3dzZXItc3BlY2lmaWMgYnVncyB3aXRoIGF1ZGlvIGdldHRpbmcgc3R1Y2suXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvU3VzcGVuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCB8fCAhc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnN1c3BlbmQgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFueSBzb3VuZHMgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxzZWxmLl9ob3dsc1tpXS5fc291bmRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl9zb3VuZHNbal0uX3BhdXNlZCkge1xuICAgICAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gc291bmQgaGFzIHBsYXllZCBhZnRlciAzMCBzZWNvbmRzLCBzdXNwZW5kIHRoZSBjb250ZXh0LlxuICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kaW5nJztcblxuICAgICAgICAvLyBIYW5kbGUgdXBkYXRpbmcgdGhlIHN0YXRlIG9mIHRoZSBhdWRpbyBjb250ZXh0IGFmdGVyIHN1c3BlbmRpbmcuXG4gICAgICAgIHZhciBoYW5kbGVTdXNwZW5zaW9uID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kZWQnO1xuXG4gICAgICAgICAgaWYgKHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCkge1xuICAgICAgICAgICAgZGVsZXRlIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZDtcbiAgICAgICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRWl0aGVyIHRoZSBzdGF0ZSBnZXRzIHN1c3BlbmRlZCBvciBpdCBpcyBpbnRlcnJ1cHRlZC5cbiAgICAgICAgLy8gRWl0aGVyIHdheSwgd2UgbmVlZCB0byB1cGRhdGUgdGhlIHN0YXRlIHRvIHN1c3BlbmRlZC5cbiAgICAgICAgc2VsZi5jdHguc3VzcGVuZCgpLnRoZW4oaGFuZGxlU3VzcGVuc2lvbiwgaGFuZGxlU3VzcGVuc2lvbik7XG4gICAgICB9LCAzMDAwMCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHJlc3VtZSB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCB3aGVuIGEgbmV3IHNvdW5kIGlzIHBsYXllZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9SZXN1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcgJiYgc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCBzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgPT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgc2VsZi5jdHgucmVzdW1lKCkudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3J1bm5pbmcnO1xuXG4gICAgICAgICAgLy8gRW1pdCB0byBhbGwgSG93bHMgdGhhdCB0aGUgYXVkaW8gaGFzIHJlc3VtZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgncmVzdW1lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGluZycpIHtcbiAgICAgICAgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuICB9O1xuXG4gIC8vIFNldHVwIHRoZSBnbG9iYWwgYXVkaW8gY29udHJvbGxlci5cbiAgdmFyIEhvd2xlciA9IG5ldyBIb3dsZXJHbG9iYWwoKTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGFuIGF1ZGlvIGdyb3VwIGNvbnRyb2xsZXIuXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgKi9cbiAgdmFyIEhvd2wgPSBmdW5jdGlvbihvKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gVGhyb3cgYW4gZXJyb3IgaWYgbm8gc291cmNlIGlzIHByb3ZpZGVkLlxuICAgIGlmICghby5zcmMgfHwgby5zcmMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdBbiBhcnJheSBvZiBzb3VyY2UgZmlsZXMgbXVzdCBiZSBwYXNzZWQgd2l0aCBhbnkgbmV3IEhvd2wuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc2VsZi5pbml0KG8pO1xuICB9O1xuICBIb3dsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IEhvd2wgZ3JvdXAgb2JqZWN0LlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2F1dG9wbGF5ID0gby5hdXRvcGxheSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2Zvcm1hdCA9ICh0eXBlb2Ygby5mb3JtYXQgIT09ICdzdHJpbmcnKSA/IG8uZm9ybWF0IDogW28uZm9ybWF0XTtcbiAgICAgIHNlbGYuX2h0bWw1ID0gby5odG1sNSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX211dGVkID0gby5tdXRlIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbG9vcCA9IG8ubG9vcCB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX3Bvb2wgPSBvLnBvb2wgfHwgNTtcbiAgICAgIHNlbGYuX3ByZWxvYWQgPSAodHlwZW9mIG8ucHJlbG9hZCA9PT0gJ2Jvb2xlYW4nIHx8IG8ucHJlbG9hZCA9PT0gJ21ldGFkYXRhJykgPyBvLnByZWxvYWQgOiB0cnVlO1xuICAgICAgc2VsZi5fcmF0ZSA9IG8ucmF0ZSB8fCAxO1xuICAgICAgc2VsZi5fc3ByaXRlID0gby5zcHJpdGUgfHwge307XG4gICAgICBzZWxmLl9zcmMgPSAodHlwZW9mIG8uc3JjICE9PSAnc3RyaW5nJykgPyBvLnNyYyA6IFtvLnNyY107XG4gICAgICBzZWxmLl92b2x1bWUgPSBvLnZvbHVtZSAhPT0gdW5kZWZpbmVkID8gby52b2x1bWUgOiAxO1xuICAgICAgc2VsZi5feGhyID0ge1xuICAgICAgICBtZXRob2Q6IG8ueGhyICYmIG8ueGhyLm1ldGhvZCA/IG8ueGhyLm1ldGhvZCA6ICdHRVQnLFxuICAgICAgICBoZWFkZXJzOiBvLnhociAmJiBvLnhoci5oZWFkZXJzID8gby54aHIuaGVhZGVycyA6IG51bGwsXG4gICAgICAgIHdpdGhDcmVkZW50aWFsczogby54aHIgJiYgby54aHIud2l0aENyZWRlbnRpYWxzID8gby54aHIud2l0aENyZWRlbnRpYWxzIDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhbGwgb3RoZXIgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSAwO1xuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmLl9lbmRUaW1lcnMgPSB7fTtcbiAgICAgIHNlbGYuX3F1ZXVlID0gW107XG4gICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbmVuZCA9IG8ub25lbmQgPyBbe2ZuOiBvLm9uZW5kfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uZmFkZSA9IG8ub25mYWRlID8gW3tmbjogby5vbmZhZGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkID0gby5vbmxvYWQgPyBbe2ZuOiBvLm9ubG9hZH1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWRlcnJvciA9IG8ub25sb2FkZXJyb3IgPyBbe2ZuOiBvLm9ubG9hZGVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheWVycm9yID0gby5vbnBsYXllcnJvciA/IFt7Zm46IG8ub25wbGF5ZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wYXVzZSA9IG8ub25wYXVzZSA/IFt7Zm46IG8ub25wYXVzZX1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXkgPSBvLm9ucGxheSA/IFt7Zm46IG8ub25wbGF5fV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc3RvcCA9IG8ub25zdG9wID8gW3tmbjogby5vbnN0b3B9XSA6IFtdO1xuICAgICAgc2VsZi5fb25tdXRlID0gby5vbm11dGUgPyBbe2ZuOiBvLm9ubXV0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnZvbHVtZSA9IG8ub252b2x1bWUgPyBbe2ZuOiBvLm9udm9sdW1lfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmF0ZSA9IG8ub25yYXRlID8gW3tmbjogby5vbnJhdGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zZWVrID0gby5vbnNlZWsgPyBbe2ZuOiBvLm9uc2Vla31dIDogW107XG4gICAgICBzZWxmLl9vbnVubG9jayA9IG8ub251bmxvY2sgPyBbe2ZuOiBvLm9udW5sb2NrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmVzdW1lID0gW107XG5cbiAgICAgIC8vIFdlYiBBdWRpbyBvciBIVE1MNSBBdWRpbz9cbiAgICAgIHNlbGYuX3dlYkF1ZGlvID0gSG93bGVyLnVzaW5nV2ViQXVkaW8gJiYgIXNlbGYuX2h0bWw1O1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IHRyeSB0byBlbmFibGUgYXVkaW8uXG4gICAgICBpZiAodHlwZW9mIEhvd2xlci5jdHggIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHggJiYgSG93bGVyLmF1dG9VbmxvY2spIHtcbiAgICAgICAgSG93bGVyLl91bmxvY2tBdWRpbygpO1xuICAgICAgfVxuXG4gICAgICAvLyBLZWVwIHRyYWNrIG9mIHRoaXMgSG93bCBncm91cCBpbiB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuXG4gICAgICBIb3dsZXIuX2hvd2xzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIElmIHRoZXkgc2VsZWN0ZWQgYXV0b3BsYXksIGFkZCBhIHBsYXkgZXZlbnQgdG8gdGhlIGxvYWQgcXVldWUuXG4gICAgICBpZiAoc2VsZi5fYXV0b3BsYXkpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0aGUgc291cmNlIGZpbGUgdW5sZXNzIG90aGVyd2lzZSBzcGVjaWZpZWQuXG4gICAgICBpZiAoc2VsZi5fcHJlbG9hZCAmJiBzZWxmLl9wcmVsb2FkICE9PSAnbm9uZScpIHtcbiAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBhdWRpbyBmaWxlLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBsb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB1cmwgPSBudWxsO1xuXG4gICAgICAvLyBJZiBubyBhdWRpbyBpcyBhdmFpbGFibGUsIHF1aXQgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGF1ZGlvIHN1cHBvcnQuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIG91ciBzb3VyY2UgaXMgaW4gYW4gYXJyYXkuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuX3NyYyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgc2VsZi5fc3JjID0gW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCB0aGUgc291cmNlcyBhbmQgcGljayB0aGUgZmlyc3Qgb25lIHRoYXQgaXMgY29tcGF0aWJsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zcmMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdmFyIGV4dCwgc3RyO1xuXG4gICAgICAgIGlmIChzZWxmLl9mb3JtYXQgJiYgc2VsZi5fZm9ybWF0W2ldKSB7XG4gICAgICAgICAgLy8gSWYgYW4gZXh0ZW5zaW9uIHdhcyBzcGVjaWZpZWQsIHVzZSB0aGF0IGluc3RlYWQuXG4gICAgICAgICAgZXh0ID0gc2VsZi5fZm9ybWF0W2ldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291cmNlIGlzIGEgc3RyaW5nLlxuICAgICAgICAgIHN0ciA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBpZiAodHlwZW9mIHN0ciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdOb24tc3RyaW5nIGZvdW5kIGluIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMgLSBpZ25vcmluZy4nKTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEV4dHJhY3QgdGhlIGZpbGUgZXh0ZW5zaW9uIGZyb20gdGhlIFVSTCBvciBiYXNlNjQgZGF0YSBVUkkuXG4gICAgICAgICAgZXh0ID0gL15kYXRhOmF1ZGlvXFwvKFteOyxdKyk7L2kuZXhlYyhzdHIpO1xuICAgICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgICBleHQgPSAvXFwuKFteLl0rKSQvLmV4ZWMoc3RyLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IGV4dFsxXS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvZyBhIHdhcm5pbmcgaWYgbm8gZXh0ZW5zaW9uIHdhcyBmb3VuZC5cbiAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ05vIGZpbGUgZXh0ZW5zaW9uIHdhcyBmb3VuZC4gQ29uc2lkZXIgdXNpbmcgdGhlIFwiZm9ybWF0XCIgcHJvcGVydHkgb3Igc3BlY2lmeSBhbiBleHRlbnNpb24uJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiB0aGlzIGV4dGVuc2lvbiBpcyBhdmFpbGFibGUuXG4gICAgICAgIGlmIChleHQgJiYgSG93bGVyLmNvZGVjcyhleHQpKSB7XG4gICAgICAgICAgdXJsID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdXJsKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBjb2RlYyBzdXBwb3J0IGZvciBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX3NyYyA9IHVybDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAvLyBJZiB0aGUgaG9zdGluZyBwYWdlIGlzIEhUVFBTIGFuZCB0aGUgc291cmNlIGlzbid0LFxuICAgICAgLy8gZHJvcCBkb3duIHRvIEhUTUw1IEF1ZGlvIHRvIGF2b2lkIE1peGVkIENvbnRlbnQgZXJyb3JzLlxuICAgICAgaWYgKHdpbmRvdy5sb2NhdGlvbi5wcm90b2NvbCA9PT0gJ2h0dHBzOicgJiYgdXJsLnNsaWNlKDAsIDUpID09PSAnaHR0cDonKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IHNvdW5kIG9iamVjdCBhbmQgYWRkIGl0IHRvIHRoZSBwb29sLlxuICAgICAgbmV3IFNvdW5kKHNlbGYpO1xuXG4gICAgICAvLyBMb2FkIGFuZCBkZWNvZGUgdGhlIGF1ZGlvIGRhdGEgZm9yIHBsYXliYWNrLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIGxvYWRCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQbGF5IGEgc291bmQgb3IgcmVzdW1lIHByZXZpb3VzIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge1N0cmluZy9OdW1iZXJ9IHNwcml0ZSAgIFNwcml0ZSBuYW1lIGZvciBzcHJpdGUgcGxheWJhY2sgb3Igc291bmQgaWQgdG8gY29udGludWUgcHJldmlvdXMuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9ICAgICAgICAgIFNvdW5kIElELlxuICAgICAqL1xuICAgIHBsYXk6IGZ1bmN0aW9uKHNwcml0ZSwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpZCA9IG51bGw7XG5cbiAgICAgIC8vIERldGVybWluZSBpZiBhIHNwcml0ZSwgc291bmQgaWQgb3Igbm90aGluZyB3YXMgcGFzc2VkXG4gICAgICBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBzcHJpdGU7XG4gICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdzdHJpbmcnICYmIHNlbGYuX3N0YXRlID09PSAnbG9hZGVkJyAmJiAhc2VsZi5fc3ByaXRlW3Nwcml0ZV0pIHtcbiAgICAgICAgLy8gSWYgdGhlIHBhc3NlZCBzcHJpdGUgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIFVzZSB0aGUgZGVmYXVsdCBzb3VuZCBzcHJpdGUgKHBsYXlzIHRoZSBmdWxsIGF1ZGlvIGxlbmd0aCkuXG4gICAgICAgIHNwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgc2luZ2xlIHBhdXNlZCBzb3VuZCB0aGF0IGlzbid0IGVuZGVkLlxuICAgICAgICAvLyBJZiB0aGVyZSBpcywgcGxheSB0aGF0IHNvdW5kLiBJZiBub3QsIGNvbnRpbnVlIGFzIHVzdWFsLlxuICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgdmFyIG51bSA9IDA7XG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkICYmICFzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgICAgIG51bSsrO1xuICAgICAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1tpXS5faWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG51bSA9PT0gMSkge1xuICAgICAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgaWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNlbGVjdGVkIG5vZGUsIG9yIGdldCBvbmUgZnJvbSB0aGUgcG9vbC5cbiAgICAgIHZhciBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX2luYWN0aXZlU291bmQoKTtcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICBpZiAoIXNvdW5kKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3QgdGhlIHNwcml0ZSBkZWZpbml0aW9uLlxuICAgICAgaWYgKGlkICYmICFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gc291bmQuX3Nwcml0ZSB8fCAnX19kZWZhdWx0JztcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIHdlIG11c3Qgd2FpdCB0byBnZXQgdGhlIGF1ZGlvJ3MgZHVyYXRpb24uXG4gICAgICAvLyBXZSBhbHNvIG5lZWQgdG8gd2FpdCB0byBtYWtlIHN1cmUgd2UgZG9uJ3QgcnVuIGludG8gcmFjZSBjb25kaXRpb25zIHdpdGhcbiAgICAgIC8vIHRoZSBvcmRlciBvZiBmdW5jdGlvbiBjYWxscy5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgLy8gU2V0IHRoZSBzcHJpdGUgdmFsdWUgb24gdGhpcyBzb3VuZC5cbiAgICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgICAvLyBNYXJrIHRoaXMgc291bmQgYXMgbm90IGVuZGVkIGluIGNhc2UgYW5vdGhlciBzb3VuZCBpcyBwbGF5ZWQgYmVmb3JlIHRoaXMgb25lIGxvYWRzLlxuICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgICAvLyBBZGQgdGhlIHNvdW5kIHRvIHRoZSBxdWV1ZSB0byBiZSBwbGF5ZWQgb24gbG9hZC5cbiAgICAgICAgdmFyIHNvdW5kSWQgPSBzb3VuZC5faWQ7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheShzb3VuZElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzb3VuZElkO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBwbGF5IHRoZSBzb3VuZCBpZiBhbiBpZCB3YXMgcGFzc2VkIGFuZCBpdCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICBpZiAoaWQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgLy8gVHJpZ2dlciB0aGUgcGxheSBldmVudCwgaW4gb3JkZXIgdG8ga2VlcCBpdGVyYXRpbmcgdGhyb3VnaCBxdWV1ZS5cbiAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgncGxheScpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSBBdWRpb0NvbnRleHQgaXNuJ3Qgc3VzcGVuZGVkLCBhbmQgcmVzdW1lIGl0IGlmIGl0IGlzLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIEhvd2xlci5fYXV0b1Jlc3VtZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZXRlcm1pbmUgaG93IGxvbmcgdG8gcGxheSBmb3IgYW5kIHdoZXJlIHRvIHN0YXJ0IHBsYXlpbmcuXG4gICAgICB2YXIgc2VlayA9IE1hdGgubWF4KDAsIHNvdW5kLl9zZWVrID4gMCA/IHNvdW5kLl9zZWVrIDogc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwKTtcbiAgICAgIHZhciBkdXJhdGlvbiA9IE1hdGgubWF4KDAsICgoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWspO1xuICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgIHZhciBzdGFydCA9IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMDtcbiAgICAgIHZhciBzdG9wID0gKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMDtcbiAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgIC8vIE1hcmsgdGhlIHNvdW5kIGFzIGVuZGVkIGluc3RhbnRseSBzbyB0aGF0IHRoaXMgYXN5bmMgcGxheWJhY2tcbiAgICAgIC8vIGRvZXNuJ3QgZ2V0IGdyYWJiZWQgYnkgYW5vdGhlciBjYWxsIHRvIHBsYXkgd2hpbGUgdGhpcyBvbmUgd2FpdHMgdG8gc3RhcnQuXG4gICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgLy8gVXBkYXRlIHRoZSBwYXJhbWV0ZXJzIG9mIHRoZSBzb3VuZC5cbiAgICAgIHZhciBzZXRQYXJhbXMgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgIHNvdW5kLl9zdGFydCA9IHN0YXJ0O1xuICAgICAgICBzb3VuZC5fc3RvcCA9IHN0b3A7XG4gICAgICAgIHNvdW5kLl9sb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuICAgICAgfTtcblxuICAgICAgLy8gRW5kIHRoZSBzb3VuZCBpbnN0YW50bHkgaWYgc2VlayBpcyBhdCB0aGUgZW5kLlxuICAgICAgaWYgKHNlZWsgPj0gc3RvcCkge1xuICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gdGhlIGFjdHVhbCBwbGF5YmFjay5cbiAgICAgIHZhciBub2RlID0gc291bmQuX25vZGU7XG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gV2ViIEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheVdlYkF1ZGlvID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICBzZWxmLl9yZWZyZXNoQnVmZmVyKHNvdW5kKTtcblxuICAgICAgICAgIC8vIFNldHVwIHRoZSBwbGF5YmFjayBwYXJhbXMuXG4gICAgICAgICAgdmFyIHZvbCA9IChzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQpID8gMCA6IHNvdW5kLl92b2x1bWU7XG4gICAgICAgICAgbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgICAvLyBQbGF5IHRoZSBzb3VuZCB1c2luZyB0aGUgc3VwcG9ydGVkIG1ldGhvZC5cbiAgICAgICAgICBpZiAodHlwZW9mIG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IHRpbWVyIGlmIG5vbmUgaXMgcHJlc2VudC5cbiAgICAgICAgICBpZiAodGltZW91dCAhPT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGlmIChIb3dsZXIuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBIb3dsZXIuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgICAgcGxheVdlYkF1ZGlvKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIGF1ZGlvIGNvbnRleHQgdG8gcmVzdW1lIGJlZm9yZSBwbGF5aW5nLlxuICAgICAgICAgIHNlbGYub25jZSgncmVzdW1lJywgcGxheVdlYkF1ZGlvKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gSFRNTDUgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5SHRtbDUgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICBub2RlLm11dGVkID0gc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IEhvd2xlci5fbXV0ZWQgfHwgbm9kZS5tdXRlZDtcbiAgICAgICAgICBub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgIC8vIFNvbWUgYnJvd3NlcnMgd2lsbCB0aHJvdyBhbiBlcnJvciBpZiB0aGlzIGlzIGNhbGxlZCB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBwbGF5ID0gbm9kZS5wbGF5KCk7XG5cbiAgICAgICAgICAgIC8vIFN1cHBvcnQgb2xkZXIgYnJvd3NlcnMgdGhhdCBkb24ndCBzdXBwb3J0IHByb21pc2VzLCBhbmQgdGh1cyBkb24ndCBoYXZlIHRoaXMgaXNzdWUuXG4gICAgICAgICAgICBpZiAocGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiBwbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgICAgICAgIC8vIEltcGxlbWVudHMgYSBsb2NrIHRvIHByZXZlbnQgRE9NRXhjZXB0aW9uOiBUaGUgcGxheSgpIHJlcXVlc3Qgd2FzIGludGVycnVwdGVkIGJ5IGEgY2FsbCB0byBwYXVzZSgpLlxuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAgICAgLy8gU2V0IHBhcmFtIHZhbHVlcyBpbW1lZGlhdGVseS5cbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG5cbiAgICAgICAgICAgICAgLy8gUmVsZWFzZXMgdGhlIGxvY2sgYW5kIGV4ZWN1dGVzIHF1ZXVlZCBhY3Rpb25zLlxuICAgICAgICAgICAgICBwbGF5XG4gICAgICAgICAgICAgICAgLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuXG4gICAgICAgICAgICAgICAgICAvLyBSZXNldCB0aGUgZW5kZWQgYW5kIHBhdXNlZCB2YWx1ZXMuXG4gICAgICAgICAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHRpbmcgcmF0ZSBiZWZvcmUgcGxheWluZyB3b24ndCB3b3JrIGluIElFLCBzbyB3ZSBzZXQgaXQgYWdhaW4gaGVyZS5cbiAgICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAgIC8vIElmIHRoZSBub2RlIGlzIHN0aWxsIHBhdXNlZCwgdGhlbiB3ZSBjYW4gYXNzdW1lIHRoZXJlIHdhcyBhIHBsYXliYWNrIGlzc3VlLlxuICAgICAgICAgICAgaWYgKG5vZGUucGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dXAgdGhlIGVuZCB0aW1lciBvbiBzcHJpdGVzIG9yIGxpc3RlbiBmb3IgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgICAgICAgaWYgKHNwcml0ZSAhPT0gJ19fZGVmYXVsdCcgfHwgc291bmQuX2xvb3ApIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgLy8gRmlyZSBlbmRlZCBvbiB0aGlzIGF1ZGlvIG5vZGUuXG4gICAgICAgICAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsIGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIElmIHRoaXMgaXMgc3RyZWFtaW5nIGF1ZGlvLCBtYWtlIHN1cmUgdGhlIHNyYyBpcyBzZXQgYW5kIGxvYWQgYWdhaW4uXG4gICAgICAgIGlmIChub2RlLnNyYyA9PT0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJykge1xuICAgICAgICAgIG5vZGUuc3JjID0gc2VsZi5fc3JjO1xuICAgICAgICAgIG5vZGUubG9hZCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUGxheSBpbW1lZGlhdGVseSBpZiByZWFkeSwgb3Igd2FpdCBmb3IgdGhlICdjYW5wbGF5dGhyb3VnaCdlIHZlbnQuXG4gICAgICAgIHZhciBsb2FkZWROb1JlYWR5U3RhdGUgPSAod2luZG93ICYmIHdpbmRvdy5lamVjdGEpIHx8ICghbm9kZS5yZWFkeVN0YXRlICYmIEhvd2xlci5fbmF2aWdhdG9yLmlzQ29jb29uSlMpO1xuICAgICAgICBpZiAobm9kZS5yZWFkeVN0YXRlID49IDMgfHwgbG9hZGVkTm9SZWFkeVN0YXRlKSB7XG4gICAgICAgICAgcGxheUh0bWw1KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAgICAgdmFyIGxpc3RlbmVyID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBCZWdpbiBwbGF5YmFjay5cbiAgICAgICAgICAgIHBsYXlIdG1sNSgpO1xuXG4gICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuICAgICAgICAgIH07XG4gICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBhdXNlIHBsYXliYWNrIGFuZCBzYXZlIGN1cnJlbnQgcG9zaXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHBhdXNlIGFsbCBpbiBncm91cCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBwYXVzZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQgb3IgYSBwbGF5KCkgcHJvbWlzZSBpcyBwZW5kaW5nLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gcGF1c2Ugd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BhdXNlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgcGF1c2VkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWxmLnNlZWsoaWRzW2ldKTtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRmlyZSB0aGUgcGF1c2UgZXZlbnQsIHVubGVzcyBgdHJ1ZWAgaXMgcGFzc2VkIGFzIHRoZSAybmQgYXJndW1lbnQuXG4gICAgICAgIGlmICghYXJndW1lbnRzWzFdKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgncGF1c2UnLCBzb3VuZCA/IHNvdW5kLl9pZCA6IG51bGwpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdG9wIHBsYXliYWNrIGFuZCByZXNldCB0byBzdGFydC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gc3RvcCBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbihpZCwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzdG9wIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzdG9wJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zdG9wKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBzdG9wcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kJ3MgQXVkaW9CdWZmZXJTb3VyY2VOb2RlIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuXG4gICAgICAgICAgICAgIC8vIElmIHRoaXMgaXMgYSBsaXZlIHN0cmVhbSwgc3RvcCBkb3dubG9hZCBvbmNlIHRoZSBhdWRpbyBpcyBzdG9wcGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzdG9wJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIE11dGUvdW5tdXRlIGEgc2luZ2xlIHNvdW5kIG9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIFNldCB0byB0cnVlIHRvIG11dGUgYW5kIGZhbHNlIHRvIHVubXV0ZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFRoZSBzb3VuZCBJRCB0byB1cGRhdGUgKG9taXQgdG8gbXV0ZS91bm11dGUgYWxsKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIG11dGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnbXV0ZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYubXV0ZShtdXRlZCwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIGFwcGx5aW5nIG11dGUvdW5tdXRlIHRvIGFsbCBzb3VuZHMsIHVwZGF0ZSB0aGUgZ3JvdXAncyB2YWx1ZS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgbXV0ZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX211dGVkO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIG11dGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgICAgIC8vIENhbmNlbCBhY3RpdmUgZmFkZSBhbmQgc2V0IHRoZSB2b2x1bWUgdG8gdGhlIGVuZCB2YWx1ZS5cbiAgICAgICAgICBpZiAoc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShzb3VuZC5faWQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzb3VuZC5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IEhvd2xlci5fbXV0ZWQgPyB0cnVlIDogbXV0ZWQ7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnbXV0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHZvbHVtZSBvZiB0aGlzIHNvdW5kIG9yIG9mIHRoZSBIb3dsIGdyb3VwLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICB2b2x1bWUoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZvbHVtZSB2YWx1ZS5cbiAgICAgKiAgIHZvbHVtZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHZvbHVtZS5cbiAgICAgKiAgIHZvbHVtZSh2b2wpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHZvbHVtZSh2b2wsIGlkKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHZvbCwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIHZhbHVlIG9mIHRoZSBncm91cHMnIHZvbHVtZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEgfHwgYXJncy5sZW5ndGggPT09IDIgJiYgdHlwZW9mIGFyZ3NbMV0gPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyB2b2x1bWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIG9yIHJldHVybiB0aGUgY3VycmVudCB2b2x1bWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugdm9sdW1lIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3ZvbHVtZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnZvbHVtZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCB2b2x1bWUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgICAgaWYgKCFhcmdzWzJdKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkW2ldKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHZvbCAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgndm9sdW1lJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5fc291bmRzWzBdO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fdm9sdW1lIDogMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZhZGUgYSBjdXJyZW50bHkgcGxheWluZyBzb3VuZCBiZXR3ZWVuIHR3byB2b2x1bWVzIChpZiBubyBpZCBpcyBwYXNzZWQsIGFsbCBzb3VuZHMgd2lsbCBmYWRlKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCAob21pdCB0byBmYWRlIGFsbCBzb3VuZHMpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgZmFkZTogZnVuY3Rpb24oZnJvbSwgdG8sIGxlbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBmYWRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdmYWRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5mYWRlKGZyb20sIHRvLCBsZW4sIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIHRvL2Zyb20vbGVuIHZhbHVlcyBhcmUgbnVtYmVycy5cbiAgICAgIGZyb20gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KGZyb20pKSwgMSk7XG4gICAgICB0byA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQodG8pKSwgMSk7XG4gICAgICBsZW4gPSBwYXJzZUZsb2F0KGxlbik7XG5cbiAgICAgIC8vIFNldCB0aGUgdm9sdW1lIHRvIHRoZSBzdGFydCBwb3NpdGlvbi5cbiAgICAgIHNlbGYudm9sdW1lKGZyb20sIGlkKTtcblxuICAgICAgLy8gRmFkZSB0aGUgdm9sdW1lIG9mIG9uZSBvciBhbGwgc291bmRzLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbGluZWFyIGZhZGUgb3IgZmFsbCBiYWNrIHRvIHRpbWVvdXRzIHdpdGggSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFN0b3AgdGhlIHByZXZpb3VzIGZhZGUgaWYgbm8gc3ByaXRlIGlzIGJlaW5nIHVzZWQgKG90aGVyd2lzZSwgdm9sdW1lIGhhbmRsZXMgdGhpcykuXG4gICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvLCBsZXQgdGhlIG5hdGl2ZSBtZXRob2RzIGRvIHRoZSBhY3R1YWwgZmFkZS5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgdmFyIGN1cnJlbnRUaW1lID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgICAgIHZhciBlbmQgPSBjdXJyZW50VGltZSArIChsZW4gLyAxMDAwKTtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSBmcm9tO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShmcm9tLCBjdXJyZW50VGltZSk7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRvLCBlbmQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3N0YXJ0RmFkZUludGVydmFsKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZHNbaV0sIHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdGFydHMgdGhlIGludGVybmFsIGludGVydmFsIHRvIGZhZGUgYSBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IHNvdW5kIFJlZmVyZW5jZSB0byBzb3VuZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaXNHcm91cCAgIElmIHRydWUsIHNldCB0aGUgdm9sdW1lIG9uIHRoZSBncm91cC5cbiAgICAgKi9cbiAgICBfc3RhcnRGYWRlSW50ZXJ2YWw6IGZ1bmN0aW9uKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZCwgaXNHcm91cCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHZvbCA9IGZyb207XG4gICAgICB2YXIgZGlmZiA9IHRvIC0gZnJvbTtcbiAgICAgIHZhciBzdGVwcyA9IE1hdGguYWJzKGRpZmYgLyAwLjAxKTtcbiAgICAgIHZhciBzdGVwTGVuID0gTWF0aC5tYXgoNCwgKHN0ZXBzID4gMCkgPyBsZW4gLyBzdGVwcyA6IGxlbik7XG4gICAgICB2YXIgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuXG4gICAgICAvLyBTdG9yZSB0aGUgdmFsdWUgYmVpbmcgZmFkZWQgdG8uXG4gICAgICBzb3VuZC5fZmFkZVRvID0gdG87XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIHZhbHVlIG9uIGVhY2ggaW50ZXJ2YWwgdGljay5cbiAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IHNldEludGVydmFsKGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBiYXNlZCBvbiB0aGUgdGltZSBzaW5jZSB0aGUgbGFzdCB0aWNrLlxuICAgICAgICB2YXIgdGljayA9IChEYXRlLm5vdygpIC0gbGFzdFRpY2spIC8gbGVuO1xuICAgICAgICBsYXN0VGljayA9IERhdGUubm93KCk7XG4gICAgICAgIHZvbCArPSBkaWZmICogdGljaztcblxuICAgICAgICAvLyBSb3VuZCB0byB3aXRoaW4gMiBkZWNpbWFsIHBvaW50cy5cbiAgICAgICAgdm9sID0gTWF0aC5yb3VuZCh2b2wgKiAxMDApIC8gMTAwO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdm9sdW1lIGlzIGluIHRoZSByaWdodCBib3VuZHMuXG4gICAgICAgIGlmIChkaWZmIDwgMCkge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWF4KHRvLCB2b2wpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWluKHRvLCB2b2wpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hhbmdlIHRoZSB2b2x1bWUuXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi52b2x1bWUodm9sLCBzb3VuZC5faWQsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCdzIHZvbHVtZS5cbiAgICAgICAgaWYgKGlzR3JvdXApIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHRoZSBmYWRlIGlzIGNvbXBsZXRlLCBzdG9wIGl0IGFuZCBmaXJlIGV2ZW50LlxuICAgICAgICBpZiAoKHRvIDwgZnJvbSAmJiB2b2wgPD0gdG8pIHx8ICh0byA+IGZyb20gJiYgdm9sID49IHRvKSkge1xuICAgICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICAgIHNlbGYudm9sdW1lKHRvLCBzb3VuZC5faWQpO1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9LCBzdGVwTGVuKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSW50ZXJuYWwgbWV0aG9kIHRoYXQgc3RvcHMgdGhlIGN1cnJlbnRseSBwbGF5aW5nIGZhZGUgd2hlblxuICAgICAqIGEgbmV3IGZhZGUgc3RhcnRzLCB2b2x1bWUgaXMgY2hhbmdlZCBvciB0aGUgc291bmQgaXMgc3RvcHBlZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9zdG9wRmFkZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgIHNlbGYudm9sdW1lKHNvdW5kLl9mYWRlVG8sIGlkKTtcbiAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBpZCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBsb29wIHBhcmFtZXRlciBvbiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBsb29wKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChsb29wKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIGZvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIGxvb3AobG9vcCwgaWQpIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvQm9vbGVhbn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgbG9vcCB2YWx1ZS5cbiAgICAgKi9cbiAgICBsb29wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIGxvb3AsIGlkLCBzb3VuZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgZm9yIGxvb3AgYW5kIGlkLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgZ3JvdSdzIGxvb3AgdmFsdWUuXG4gICAgICAgIHJldHVybiBzZWxmLl9sb29wO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdib29sZWFuJykge1xuICAgICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICAgIHNlbGYuX2xvb3AgPSBsb29wO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9sb29wIDogZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBsb29wZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9sb29wID0gbG9vcDtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IGxvb3A7XG4gICAgICAgICAgICBpZiAobG9vcCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3A7XG5cbiAgICAgICAgICAgICAgLy8gSWYgcGxheWluZywgcmVzdGFydCBwbGF5YmFjayB0byBlbnN1cmUgbG9vcGluZyB1cGRhdGVzLlxuICAgICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkc1tpXSkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLnBhdXNlKGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHBsYXliYWNrIHJhdGUgb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgcmF0ZSgpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUocmF0ZSkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHJhdGUocmF0ZSwgaWQpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKi9cbiAgICByYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHJhdGUsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHJhdGUgb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHJhdGUgdmFsdWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGxheWJhY2sgcmF0ZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdmFsdWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHJhdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBsYXliYWNrIHJhdGUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3JhdGUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5yYXRlLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHJhdGUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fcmF0ZSA9IHJhdGU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2sgb2Ygb3VyIHBvc2l0aW9uIHdoZW4gdGhlIHJhdGUgY2hhbmdlZCBhbmQgdXBkYXRlIHRoZSBwbGF5YmFja1xuICAgICAgICAgICAgLy8gc3RhcnQgcG9zaXRpb24gc28gd2UgY2FuIHByb3Blcmx5IGFkanVzdCB0aGUgc2VlayBwb3NpdGlvbiBmb3IgdGltZSBlbGFwc2VkLlxuICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZFtpXSkpIHtcbiAgICAgICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IHNlbGYuX3dlYkF1ZGlvID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSA6IHNvdW5kLl9wbGF5U3RhcnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzb3VuZC5fcmF0ZSA9IHJhdGU7XG5cbiAgICAgICAgICAgIC8vIENoYW5nZSB0aGUgcGxheWJhY2sgcmF0ZS5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShyYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGxheWJhY2tSYXRlID0gcmF0ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRpbWVycy5cbiAgICAgICAgICAgIHZhciBzZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgIHZhciBkdXJhdGlvbiA9ICgoc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdKSAvIDEwMDApIC0gc2VlaztcbiAgICAgICAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG5cbiAgICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IGVuZCB0aW1lciBpZiBzb3VuZCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkW2ldXSB8fCAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkW2ldKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW2lkW2ldXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdyYXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3JhdGUgOiBzZWxmLl9yYXRlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgc2VlayBwb3NpdGlvbiBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBzZWVrKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhzZWVrKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBzb3VuZCBub2RlLlxuICAgICAqICAgc2VlayhzZWVrLCBpZCkgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqL1xuICAgIHNlZWs6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgc2VlaywgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcG9zaXRpb24gb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyBzZWVrIHBvc2l0aW9uLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZXJlIGlzIG5vIElELCBiYWlsIG91dC5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHJldHVybiAwO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHNlZWsgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3NlZWsnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnNlZWsuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIHNlZWsgPj0gMCkge1xuICAgICAgICAgIC8vIFBhdXNlIHRoZSBzb3VuZCBhbmQgdXBkYXRlIHBvc2l0aW9uIGZvciByZXN0YXJ0aW5nIHBsYXliYWNrLlxuICAgICAgICAgIHZhciBwbGF5aW5nID0gc2VsZi5wbGF5aW5nKGlkKTtcbiAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCwgdHJ1ZSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gTW92ZSB0aGUgcG9zaXRpb24gb2YgdGhlIHRyYWNrIGFuZCBjYW5jZWwgdGltZXIuXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWQpO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSBzZWVrIHBvc2l0aW9uIGZvciBIVE1MNSBBdWRpby5cbiAgICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTZWVrIGFuZCBlbWl0IHdoZW4gcmVhZHkuXG4gICAgICAgICAgdmFyIHNlZWtBbmRFbWl0ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBpZiB0aGUgc291bmQgd2FzIHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgICBzZWxmLnBsYXkoaWQsIHRydWUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzZWVrJywgaWQpO1xuICAgICAgICAgIH07XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgcGxheSBsb2NrIHRvIGJlIHVuc2V0IGJlZm9yZSBlbWl0dGluZyAoSFRNTDUgQXVkaW8pLlxuICAgICAgICAgIGlmIChwbGF5aW5nICYmICFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIGVtaXRTZWVrID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIHJlYWxUaW1lID0gc2VsZi5wbGF5aW5nKGlkKSA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgLSBzb3VuZC5fcGxheVN0YXJ0IDogMDtcbiAgICAgICAgICAgIHZhciByYXRlU2VlayA9IHNvdW5kLl9yYXRlU2VlayA/IHNvdW5kLl9yYXRlU2VlayAtIHNvdW5kLl9zZWVrIDogMDtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fc2VlayArIChyYXRlU2VlayArIHJlYWxUaW1lICogTWF0aC5hYnMoc291bmQuX3JhdGUpKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYSBzcGVjaWZpYyBzb3VuZCBpcyBjdXJyZW50bHkgcGxheWluZyBvciBub3QgKGlmIGlkIGlzIHByb3ZpZGVkKSwgb3IgY2hlY2sgaWYgYXQgbGVhc3Qgb25lIG9mIHRoZSBzb3VuZHMgaW4gdGhlIGdyb3VwIGlzIHBsYXlpbmcgb3Igbm90LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gIGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHRoZSB3aG9sZSBzb3VuZCBncm91cCBpcyBjaGVja2VkLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59IFRydWUgaWYgcGxheWluZyBhbmQgZmFsc2UgaWYgbm90LlxuICAgICAqL1xuICAgIHBsYXlpbmc6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIENoZWNrIHRoZSBwYXNzZWQgc291bmQgSUQgKGlmIGFueSkuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAnbnVtYmVyJykge1xuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyAhc291bmQuX3BhdXNlZCA6IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBPdGhlcndpc2UsIGxvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGVjayBpZiBhbnkgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5fc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCB0aGUgZHVyYXRpb24gb2YgdGhpcyBzb3VuZC4gUGFzc2luZyBhIHNvdW5kIGlkIHdpbGwgcmV0dXJuIHRoZSBzcHJpdGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCByZXR1cm4gZnVsbCBzb3VyY2UgZHVyYXRpb24uXG4gICAgICogQHJldHVybiB7TnVtYmVyfSBBdWRpbyBkdXJhdGlvbiBpbiBzZWNvbmRzLlxuICAgICAqL1xuICAgIGR1cmF0aW9uOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGR1cmF0aW9uID0gc2VsZi5fZHVyYXRpb247XG5cbiAgICAgIC8vIElmIHdlIHBhc3MgYW4gSUQsIGdldCB0aGUgc291bmQgYW5kIHJldHVybiB0aGUgc3ByaXRlIGxlbmd0aC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgZHVyYXRpb24gPSBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0gLyAxMDAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gZHVyYXRpb247XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybnMgdGhlIGN1cnJlbnQgbG9hZGVkIHN0YXRlIG9mIHRoaXMgSG93bC5cbiAgICAgKiBAcmV0dXJuIHtTdHJpbmd9ICd1bmxvYWRlZCcsICdsb2FkaW5nJywgJ2xvYWRlZCdcbiAgICAgKi9cbiAgICBzdGF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4gdGhpcy5fc3RhdGU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSB0aGUgY3VycmVudCBIb3dsIG9iamVjdC5cbiAgICAgKiBUaGlzIHdpbGwgaW1tZWRpYXRlbHkgc3RvcCBhbGwgc291bmQgaW5zdGFuY2VzIGF0dGFjaGVkIHRvIHRoaXMgZ3JvdXAuXG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU3RvcCBwbGF5aW5nIGFueSBhY3RpdmUgc291bmRzLlxuICAgICAgdmFyIHNvdW5kcyA9IHNlbGYuX3NvdW5kcztcbiAgICAgIGZvciAodmFyIGk9MDsgaTxzb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gU3RvcCB0aGUgc291bmQgaWYgaXQgaXMgY3VycmVudGx5IHBsYXlpbmcuXG4gICAgICAgIGlmICghc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICBzZWxmLnN0b3Aoc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZW1vdmUgdGhlIHNvdXJjZSBvciBkaXNjb25uZWN0LlxuICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gU2V0IHRoZSBzb3VyY2UgdG8gMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kc1tpXS5fbm9kZSk7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgYW55IGV2ZW50IGxpc3RlbmVycy5cbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzb3VuZHNbaV0uX2Vycm9yRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc291bmRzW2ldLl9sb2FkRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzb3VuZHNbaV0uX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBSZWxlYXNlIHRoZSBBdWRpbyBvYmplY3QgYmFjayB0byB0aGUgcG9vbC5cbiAgICAgICAgICBIb3dsZXIuX3JlbGVhc2VIdG1sNUF1ZGlvKHNvdW5kc1tpXS5fbm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBFbXB0eSBvdXQgYWxsIG9mIHRoZSBub2Rlcy5cbiAgICAgICAgZGVsZXRlIHNvdW5kc1tpXS5fbm9kZTtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgYWxsIHRpbWVycyBhcmUgY2xlYXJlZCBvdXQuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmRzW2ldLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSB0aGUgcmVmZXJlbmNlcyBpbiB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICB2YXIgaW5kZXggPSBIb3dsZXIuX2hvd2xzLmluZGV4T2Yoc2VsZik7XG4gICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICBIb3dsZXIuX2hvd2xzLnNwbGljZShpbmRleCwgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGV0ZSB0aGlzIHNvdW5kIGZyb20gdGhlIGNhY2hlIChpZiBubyBvdGhlciBIb3dsIGlzIHVzaW5nIGl0KS5cbiAgICAgIHZhciByZW1DYWNoZSA9IHRydWU7XG4gICAgICBmb3IgKGk9MDsgaTxIb3dsZXIuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChIb3dsZXIuX2hvd2xzW2ldLl9zcmMgPT09IHNlbGYuX3NyYyB8fCBzZWxmLl9zcmMuaW5kZXhPZihIb3dsZXIuX2hvd2xzW2ldLl9zcmMpID49IDApIHtcbiAgICAgICAgICByZW1DYWNoZSA9IGZhbHNlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjYWNoZSAmJiByZW1DYWNoZSkge1xuICAgICAgICBkZWxldGUgY2FjaGVbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgZ2xvYmFsIGVycm9ycy5cbiAgICAgIEhvd2xlci5ub0F1ZGlvID0gZmFsc2U7XG5cbiAgICAgIC8vIENsZWFyIG91dCBgc2VsZmAuXG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYgPSBudWxsO1xuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50LlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgb25jZSAgKElOVEVSTkFMKSBNYXJrcyBldmVudCB0byBmaXJlIG9ubHkgb25jZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uOiBmdW5jdGlvbihldmVudCwgZm4sIGlkLCBvbmNlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBldmVudHMucHVzaChvbmNlID8ge2lkOiBpZCwgZm46IGZuLCBvbmNlOiBvbmNlfSA6IHtpZDogaWQsIGZuOiBmbn0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGEgY3VzdG9tIGV2ZW50LiBDYWxsIHdpdGhvdXQgcGFyYW1ldGVycyB0byByZW1vdmUgYWxsIGV2ZW50cy5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gcmVtb3ZlLiBMZWF2ZSBlbXB0eSB0byByZW1vdmUgYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgcmVtb3ZlIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9mZjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIEFsbG93IHBhc3NpbmcganVzdCBhbiBldmVudCBhbmQgSUQuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IGZuO1xuICAgICAgICBmbiA9IG51bGw7XG4gICAgICB9XG5cbiAgICAgIGlmIChmbiB8fCBpZCkge1xuICAgICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIHJlbW92ZSB0aGUgcGFzc2VkIGZ1bmN0aW9uLlxuICAgICAgICBmb3IgKGk9MDsgaTxldmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICB2YXIgaXNJZCA9IChpZCA9PT0gZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICBpZiAoZm4gPT09IGV2ZW50c1tpXS5mbiAmJiBpc0lkIHx8ICFmbiAmJiBpc0lkKSB7XG4gICAgICAgICAgICBldmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50KSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIHRoaXMgdHlwZS5cbiAgICAgICAgc2VsZlsnX29uJyArIGV2ZW50XSA9IFtdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgZXZlcnkgdHlwZS5cbiAgICAgICAgdmFyIGtleXMgPSBPYmplY3Qua2V5cyhzZWxmKTtcbiAgICAgICAgZm9yIChpPTA7IGk8a2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICgoa2V5c1tpXS5pbmRleE9mKCdfb24nKSA9PT0gMCkgJiYgQXJyYXkuaXNBcnJheShzZWxmW2tleXNbaV1dKSkge1xuICAgICAgICAgICAgc2VsZltrZXlzW2ldXSA9IFtdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50IGFuZCByZW1vdmUgaXQgb25jZSBmaXJlZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbmNlOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYub24oZXZlbnQsIGZuLCBpZCwgMSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBFbWl0IGFsbCBldmVudHMgb2YgYSBzcGVjaWZpYyB0eXBlIGFuZCBwYXNzIHRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBTb3VuZCBJRC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IG1zZyAgIE1lc3NhZ2UgdG8gZ28gd2l0aCBldmVudC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbWl0OiBmdW5jdGlvbihldmVudCwgaWQsIG1zZykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgZmlyZSBhbGwgZnVuY3Rpb25zLlxuICAgICAgZm9yICh2YXIgaT1ldmVudHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICAvLyBPbmx5IGZpcmUgdGhlIGxpc3RlbmVyIGlmIHRoZSBjb3JyZWN0IElEIGlzIHVzZWQuXG4gICAgICAgIGlmICghZXZlbnRzW2ldLmlkIHx8IGV2ZW50c1tpXS5pZCA9PT0gaWQgfHwgZXZlbnQgPT09ICdsb2FkJykge1xuICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oZm4pIHtcbiAgICAgICAgICAgIGZuLmNhbGwodGhpcywgaWQsIG1zZyk7XG4gICAgICAgICAgfS5iaW5kKHNlbGYsIGV2ZW50c1tpXS5mbiksIDApO1xuXG4gICAgICAgICAgLy8gSWYgdGhpcyBldmVudCB3YXMgc2V0dXAgd2l0aCBgb25jZWAsIHJlbW92ZSBpdC5cbiAgICAgICAgICBpZiAoZXZlbnRzW2ldLm9uY2UpIHtcbiAgICAgICAgICAgIHNlbGYub2ZmKGV2ZW50LCBldmVudHNbaV0uZm4sIGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBhc3MgdGhlIGV2ZW50IHR5cGUgaW50byBsb2FkIHF1ZXVlIHNvIHRoYXQgaXQgY2FuIGNvbnRpbnVlIHN0ZXBwaW5nLlxuICAgICAgc2VsZi5fbG9hZFF1ZXVlKGV2ZW50KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFF1ZXVlIG9mIGFjdGlvbnMgaW5pdGlhdGVkIGJlZm9yZSB0aGUgc291bmQgaGFzIGxvYWRlZC5cbiAgICAgKiBUaGVzZSB3aWxsIGJlIGNhbGxlZCBpbiBzZXF1ZW5jZSwgd2l0aCB0aGUgbmV4dCBvbmx5IGZpcmluZ1xuICAgICAqIGFmdGVyIHRoZSBwcmV2aW91cyBoYXMgZmluaXNoZWQgZXhlY3V0aW5nIChldmVuIGlmIGFzeW5jIGxpa2UgcGxheSkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfbG9hZFF1ZXVlOiBmdW5jdGlvbihldmVudCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB2YXIgdGFzayA9IHNlbGYuX3F1ZXVlWzBdO1xuXG4gICAgICAgIC8vIFJlbW92ZSB0aGlzIHRhc2sgaWYgYSBtYXRjaGluZyBldmVudCB3YXMgcGFzc2VkLlxuICAgICAgICBpZiAodGFzay5ldmVudCA9PT0gZXZlbnQpIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5zaGlmdCgpO1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSB0YXNrIGlmIG5vIGV2ZW50IHR5cGUgaXMgcGFzc2VkLlxuICAgICAgICBpZiAoIWV2ZW50KSB7XG4gICAgICAgICAgdGFzay5hY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmlyZWQgd2hlbiBwbGF5YmFjayBlbmRzIGF0IHRoZSBlbmQgb2YgdGhlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbmRlZDogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlO1xuXG4gICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgSUUgYW5kIHRoZXJlIHdhcyBuZXR3b3JrIGxhdGVuY3kgd2UgbWF5IGJlIGNsaXBwaW5nXG4gICAgICAvLyBhdWRpbyBiZWZvcmUgaXQgY29tcGxldGVzIHBsYXlpbmcuIExldHMgY2hlY2sgdGhlIG5vZGUgdG8gbWFrZSBzdXJlIGl0XG4gICAgICAvLyBiZWxpZXZlcyBpdCBoYXMgY29tcGxldGVkLCBiZWZvcmUgZW5kaW5nIHRoZSBwbGF5YmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLnBhdXNlZCAmJiAhc291bmQuX25vZGUuZW5kZWQgJiYgc291bmQuX25vZGUuY3VycmVudFRpbWUgPCBzb3VuZC5fc3RvcCkge1xuICAgICAgICBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCAxMDApO1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gU2hvdWxkIHRoaXMgc291bmQgbG9vcD9cbiAgICAgIHZhciBsb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuXG4gICAgICAvLyBGaXJlIHRoZSBlbmRlZCBldmVudC5cbiAgICAgIHNlbGYuX2VtaXQoJ2VuZCcsIHNvdW5kLl9pZCk7XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGZvciBIVE1MNSBBdWRpbyBsb29wLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzdGFydCB0aGlzIHRpbWVyIGlmIG9uIGEgV2ViIEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgdmFyIHRpbWVvdXQgPSAoKHNvdW5kLl9zdG9wIC0gc291bmQuX3N0YXJ0KSAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJrIHRoZSBub2RlIGFzIHBhdXNlZC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuXG4gICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG5cbiAgICAgICAgLy8gQXR0ZW1wdCB0byBhdXRvLXN1c3BlbmQgQXVkaW9Db250ZXh0IGlmIG5vIHNvdW5kcyBhcmUgc3RpbGwgcGxheWluZy5cbiAgICAgICAgSG93bGVyLl9hdXRvU3VzcGVuZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXaGVuIHVzaW5nIGEgc3ByaXRlLCBlbmQgdGhlIHRyYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENsZWFyIHRoZSBlbmQgdGltZXIgZm9yIGEgc291bmQgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYXJUaW1lcjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZF0pIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIHRpbWVvdXQgb3IgcmVtb3ZlIHRoZSBlbmRlZCBsaXN0ZW5lci5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLl9lbmRUaW1lcnNbaWRdICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX2VuZFRpbWVyc1tpZF0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tpZF0sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWxldGUgc2VsZi5fZW5kVGltZXJzW2lkXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiB0aGUgc291bmQgaWRlbnRpZmllZCBieSB0aGlzIElELCBvciByZXR1cm4gbnVsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFNvdW5kIElEXG4gICAgICogQHJldHVybiB7T2JqZWN0fSAgICBTb3VuZCBvYmplY3Qgb3IgbnVsbC5cbiAgICAgKi9cbiAgICBfc291bmRCeUlkOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgZmluZCB0aGUgb25lIHdpdGggdGhpcyBJRC5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKGlkID09PSBzZWxmLl9zb3VuZHNbaV0uX2lkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGluYWN0aXZlIHNvdW5kIGZyb20gdGhlIHBvb2wgb3IgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH0gU291bmQgcGxheWJhY2sgb2JqZWN0LlxuICAgICAqL1xuICAgIF9pbmFjdGl2ZVNvdW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgc2VsZi5fZHJhaW4oKTtcblxuICAgICAgLy8gRmluZCB0aGUgZmlyc3QgaW5hY3RpdmUgbm9kZSB0byByZWN5Y2xlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV0ucmVzZXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpbmFjdGl2ZSBub2RlIHdhcyBmb3VuZCwgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgIHJldHVybiBuZXcgU291bmQoc2VsZik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIERyYWluIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMgZnJvbSB0aGUgcG9vbC5cbiAgICAgKi9cbiAgICBfZHJhaW46IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGxpbWl0ID0gc2VsZi5fcG9vbDtcbiAgICAgIHZhciBjbnQgPSAwO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBJZiB0aGVyZSBhcmUgbGVzcyBzb3VuZHMgdGhhbiB0aGUgbWF4IHBvb2wgc2l6ZSwgd2UgYXJlIGRvbmUuXG4gICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCA8IGxpbWl0KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnQgdGhlIG51bWJlciBvZiBpbmFjdGl2ZSBzb3VuZHMuXG4gICAgICBmb3IgKGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICBjbnQrKztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgZXhjZXNzIGluYWN0aXZlIHNvdW5kcywgZ29pbmcgaW4gcmV2ZXJzZSBvcmRlci5cbiAgICAgIGZvciAoaT1zZWxmLl9zb3VuZHMubGVuZ3RoIC0gMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIGlmIChjbnQgPD0gbGltaXQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIGF1ZGlvIHNvdXJjZSB3aGVuIHVzaW5nIFdlYiBBdWRpby5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc2VsZi5fc291bmRzW2ldLl9ub2RlKSB7XG4gICAgICAgICAgICBzZWxmLl9zb3VuZHNbaV0uX25vZGUuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBSZW1vdmUgc291bmRzIHVudGlsIHdlIGhhdmUgdGhlIHBvb2wgc2l6ZS5cbiAgICAgICAgICBzZWxmLl9zb3VuZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNudC0tO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgSUQncyBmcm9tIHRoZSBzb3VuZHMgcG9vbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIE9ubHkgcmV0dXJuIG9uZSBJRCBpZiBvbmUgaXMgcGFzc2VkLlxuICAgICAqIEByZXR1cm4ge0FycmF5fSAgICBBcnJheSBvZiBJRHMuXG4gICAgICovXG4gICAgX2dldFNvdW5kSWRzOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICB2YXIgaWRzID0gW107XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZHMucHVzaChzZWxmLl9zb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpZHM7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gW2lkXTtcbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgc291bmQgYmFjayBpbnRvIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9yZWZyZXNoQnVmZmVyOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgYnVmZmVyIHNvdXJjZSBmb3IgcGxheWJhY2suXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UgPSBIb3dsZXIuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IGNhY2hlW3NlbGYuX3NyY107XG5cbiAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGNvcnJlY3Qgbm9kZS5cbiAgICAgIGlmIChzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9wYW5uZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCBsb29waW5nIGFuZCBwbGF5YmFjayByYXRlLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBzb3VuZC5fbG9vcDtcbiAgICAgIGlmIChzb3VuZC5fbG9vcCkge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3AgfHwgMDtcbiAgICAgIH1cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUoc291bmQuX3JhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUHJldmVudCBtZW1vcnkgbGVha3MgYnkgY2xlYW5pbmcgdXAgdGhlIGJ1ZmZlciBzb3VyY2UgYWZ0ZXIgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIFNvdW5kJ3MgYXVkaW8gbm9kZSBjb250YWluaW5nIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFuQnVmZmVyOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaXNJT1MgPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci52ZW5kb3IuaW5kZXhPZignQXBwbGUnKSA+PSAwO1xuXG4gICAgICBpZiAoIW5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoSG93bGVyLl9zY3JhdGNoQnVmZmVyICYmIG5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLm9uZW5kZWQgPSBudWxsO1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5kaXNjb25uZWN0KDApO1xuICAgICAgICBpZiAoaXNJT1MpIHtcbiAgICAgICAgICB0cnkgeyBub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBIb3dsZXIuX3NjcmF0Y2hCdWZmZXI7IH0gY2F0Y2goZSkge31cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgbm9kZS5idWZmZXJTb3VyY2UgPSBudWxsO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0IHRoZSBzb3VyY2UgdG8gYSAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBBdWRpbyBub2RlIHRvIGNsZWFyLlxuICAgICAqL1xuICAgIF9jbGVhclNvdW5kOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgY2hlY2tJRSA9IC9NU0lFIHxUcmlkZW50XFwvLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudCk7XG4gICAgICBpZiAoIWNoZWNrSUUpIHtcbiAgICAgICAgbm9kZS5zcmMgPSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBzb3VuZCBvYmplY3QsIHdoaWNoIGVhY2ggbm9kZSBhdHRhY2hlZCB0byBhIEhvd2wgZ3JvdXAgaXMgY29udGFpbmVkIGluLlxuICAgKiBAcGFyYW0ge09iamVjdH0gaG93bCBUaGUgSG93bCBwYXJlbnQgZ3JvdXAuXG4gICAqL1xuICB2YXIgU291bmQgPSBmdW5jdGlvbihob3dsKSB7XG4gICAgdGhpcy5fcGFyZW50ID0gaG93bDtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgU291bmQucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgU291bmQgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdGhlIGRlZmF1bHQgcGFyYW1ldGVycy5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSB1bmlxdWUgSUQgZm9yIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICAvLyBBZGQgaXRzZWxmIHRvIHRoZSBwYXJlbnQncyBwb29sLlxuICAgICAgcGFyZW50Ll9zb3VuZHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gQ3JlYXRlIHRoZSBuZXcgbm9kZS5cbiAgICAgIHNlbGYuY3JlYXRlKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgYW5kIHNldHVwIGEgbmV3IHNvdW5kIG9iamVjdCwgd2hldGhlciBIVE1MNSBBdWRpbyBvciBXZWIgQXVkaW8uXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgY3JlYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG4gICAgICB2YXIgdm9sdW1lID0gKEhvd2xlci5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgc2VsZi5fcGFyZW50Ll9tdXRlZCkgPyAwIDogc2VsZi5fdm9sdW1lO1xuXG4gICAgICBpZiAocGFyZW50Ll93ZWJBdWRpbykge1xuICAgICAgICAvLyBDcmVhdGUgdGhlIGdhaW4gbm9kZSBmb3IgY29udHJvbGxpbmcgdm9sdW1lICh0aGUgc291cmNlIHdpbGwgY29ubmVjdCB0byB0aGlzKS5cbiAgICAgICAgc2VsZi5fbm9kZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc2VsZi5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNlbGYuX25vZGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fbm9kZS5jb25uZWN0KEhvd2xlci5tYXN0ZXJHYWluKTtcbiAgICAgIH0gZWxzZSBpZiAoIUhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIC8vIEdldCBhbiB1bmxvY2tlZCBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC5cbiAgICAgICAgc2VsZi5fbm9kZSA9IEhvd2xlci5fb2J0YWluSHRtbDVBdWRpbygpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgZXJyb3JzIChodHRwOi8vZGV2LnczLm9yZy9odG1sNS9zcGVjLWF1dGhvci12aWV3L3NwZWMuaHRtbCNtZWRpYWVycm9yKS5cbiAgICAgICAgc2VsZi5fZXJyb3JGbiA9IHNlbGYuX2Vycm9yTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yICdjYW5wbGF5dGhyb3VnaCcgZXZlbnQgdG8gbGV0IHVzIGtub3cgdGhlIHNvdW5kIGlzIHJlYWR5LlxuICAgICAgICBzZWxmLl9sb2FkRm4gPSBzZWxmLl9sb2FkTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIHRoZSAnZW5kZWQnIGV2ZW50IG9uIHRoZSBzb3VuZCB0byBhY2NvdW50IGZvciBlZGdlLWNhc2Ugd2hlcmVcbiAgICAgICAgLy8gYSBmaW5pdGUgc291bmQgaGFzIGEgZHVyYXRpb24gb2YgSW5maW5pdHkuXG4gICAgICAgIHNlbGYuX2VuZEZuID0gc2VsZi5fZW5kTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gU2V0dXAgdGhlIG5ldyBhdWRpbyBub2RlLlxuICAgICAgICBzZWxmLl9ub2RlLnNyYyA9IHBhcmVudC5fc3JjO1xuICAgICAgICBzZWxmLl9ub2RlLnByZWxvYWQgPSBwYXJlbnQuX3ByZWxvYWQgPT09IHRydWUgPyAnYXV0bycgOiBwYXJlbnQuX3ByZWxvYWQ7XG4gICAgICAgIHNlbGYuX25vZGUudm9sdW1lID0gdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuXG4gICAgICAgIC8vIEJlZ2luIGxvYWRpbmcgdGhlIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fbm9kZS5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXNldCB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kIHRvIHRoZSBvcmlnaW5hbCBzdGF0ZSAoZm9yIHJlY3ljbGUpLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIHJlc2V0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBvZiB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcmF0ZVNlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIG5ldyBJRCBzbyB0aGF0IGl0IGlzbid0IGNvbmZ1c2VkIHdpdGggdGhlIHByZXZpb3VzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVycm9yIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lcnJvckxpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gRmlyZSBhbiBlcnJvciBldmVudCBhbmQgcGFzcyBiYWNrIHRoZSBjb2RlLlxuICAgICAgc2VsZi5fcGFyZW50Ll9lbWl0KCdsb2FkZXJyb3InLCBzZWxmLl9pZCwgc2VsZi5fbm9kZS5lcnJvciA/IHNlbGYuX25vZGUuZXJyb3IuY29kZSA6IDApO1xuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBjYW5wbGF5dGhyb3VnaCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfbG9hZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICAgIGlmIChPYmplY3Qua2V5cyhwYXJlbnQuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHBhcmVudC5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHBhcmVudC5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgICB9XG5cbiAgICAgIGlmIChwYXJlbnQuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICBwYXJlbnQuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgIHBhcmVudC5fZW1pdCgnbG9hZCcpO1xuICAgICAgICBwYXJlbnQuX2xvYWRRdWV1ZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlbmRlZCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZW5kTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gT25seSBoYW5kbGUgdGhlIGBlbmRlZGBgIGV2ZW50IGlmIHRoZSBkdXJhdGlvbiBpcyBJbmZpbml0eS5cbiAgICAgIGlmIChwYXJlbnQuX2R1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhcmVudCBkdXJhdGlvbiB0byBtYXRjaCB0aGUgcmVhbCBhdWRpbyBkdXJhdGlvbi5cbiAgICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgc3ByaXRlIHRoYXQgY29ycmVzcG9uZHMgdG8gdGhlIHJlYWwgZHVyYXRpb24uXG4gICAgICAgIGlmIChwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgcGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID0gcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDA7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHJlZ3VsYXIgZW5kZWQgbWV0aG9kLlxuICAgICAgICBwYXJlbnQuX2VuZGVkKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIgc2luY2UgdGhlIGR1cmF0aW9uIGlzIG5vdyBjb3JyZWN0LlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICB2YXIgY2FjaGUgPSB7fTtcblxuICAvKipcbiAgICogQnVmZmVyIGEgc291bmQgZnJvbSBVUkwsIERhdGEgVVJJIG9yIGNhY2hlIGFuZCBkZWNvZGUgdG8gYXVkaW8gc291cmNlIChXZWIgQXVkaW8gQVBJKS5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKi9cbiAgdmFyIGxvYWRCdWZmZXIgPSBmdW5jdGlvbihzZWxmKSB7XG4gICAgdmFyIHVybCA9IHNlbGYuX3NyYztcblxuICAgIC8vIENoZWNrIGlmIHRoZSBidWZmZXIgaGFzIGFscmVhZHkgYmVlbiBjYWNoZWQgYW5kIHVzZSBpdCBpbnN0ZWFkLlxuICAgIGlmIChjYWNoZVt1cmxdKSB7XG4gICAgICAvLyBTZXQgdGhlIGR1cmF0aW9uIGZyb20gdGhlIGNhY2hlLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSBjYWNoZVt1cmxdLmR1cmF0aW9uO1xuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VuZCBpbnRvIHRoaXMgSG93bC5cbiAgICAgIGxvYWRTb3VuZChzZWxmKTtcblxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXmRhdGE6W147XSs7YmFzZTY0LC8udGVzdCh1cmwpKSB7XG4gICAgICAvLyBEZWNvZGUgdGhlIGJhc2U2NCBkYXRhIFVSSSB3aXRob3V0IFhIUiwgc2luY2Ugc29tZSBicm93c2VycyBkb24ndCBzdXBwb3J0IGl0LlxuICAgICAgdmFyIGRhdGEgPSBhdG9iKHVybC5zcGxpdCgnLCcpWzFdKTtcbiAgICAgIHZhciBkYXRhVmlldyA9IG5ldyBVaW50OEFycmF5KGRhdGEubGVuZ3RoKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxkYXRhLmxlbmd0aDsgKytpKSB7XG4gICAgICAgIGRhdGFWaWV3W2ldID0gZGF0YS5jaGFyQ29kZUF0KGkpO1xuICAgICAgfVxuXG4gICAgICBkZWNvZGVBdWRpb0RhdGEoZGF0YVZpZXcuYnVmZmVyLCBzZWxmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTG9hZCB0aGUgYnVmZmVyIGZyb20gdGhlIFVSTC5cbiAgICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTtcbiAgICAgIHhoci5vcGVuKHNlbGYuX3hoci5tZXRob2QsIHVybCwgdHJ1ZSk7XG4gICAgICB4aHIud2l0aENyZWRlbnRpYWxzID0gc2VsZi5feGhyLndpdGhDcmVkZW50aWFscztcbiAgICAgIHhoci5yZXNwb25zZVR5cGUgPSAnYXJyYXlidWZmZXInO1xuXG4gICAgICAvLyBBcHBseSBhbnkgY3VzdG9tIGhlYWRlcnMgdG8gdGhlIHJlcXVlc3QuXG4gICAgICBpZiAoc2VsZi5feGhyLmhlYWRlcnMpIHtcbiAgICAgICAgT2JqZWN0LmtleXMoc2VsZi5feGhyLmhlYWRlcnMpLmZvckVhY2goZnVuY3Rpb24oa2V5KSB7XG4gICAgICAgICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoa2V5LCBzZWxmLl94aHIuaGVhZGVyc1trZXldKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGdldCBhIHN1Y2Nlc3NmdWwgcmVzcG9uc2UgYmFjay5cbiAgICAgICAgdmFyIGNvZGUgPSAoeGhyLnN0YXR1cyArICcnKVswXTtcbiAgICAgICAgaWYgKGNvZGUgIT09ICcwJyAmJiBjb2RlICE9PSAnMicgJiYgY29kZSAhPT0gJzMnKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0ZhaWxlZCBsb2FkaW5nIGF1ZGlvIGZpbGUgd2l0aCBzdGF0dXM6ICcgKyB4aHIuc3RhdHVzICsgJy4nKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBkZWNvZGVBdWRpb0RhdGEoeGhyLnJlc3BvbnNlLCBzZWxmKTtcbiAgICAgIH07XG4gICAgICB4aHIub25lcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBJZiB0aGVyZSBpcyBhbiBlcnJvciwgc3dpdGNoIHRvIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgICAgICBkZWxldGUgY2FjaGVbdXJsXTtcbiAgICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNhZmVYaHJTZW5kKHhocik7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZW5kIHRoZSBYSFIgcmVxdWVzdCB3cmFwcGVkIGluIGEgdHJ5L2NhdGNoLlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IHhociBYSFIgdG8gc2VuZC5cbiAgICovXG4gIHZhciBzYWZlWGhyU2VuZCA9IGZ1bmN0aW9uKHhocikge1xuICAgIHRyeSB7XG4gICAgICB4aHIuc2VuZCgpO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHhoci5vbmVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBEZWNvZGUgYXVkaW8gZGF0YSBmcm9tIGFuIGFycmF5IGJ1ZmZlci5cbiAgICogQHBhcmFtICB7QXJyYXlCdWZmZXJ9IGFycmF5YnVmZmVyIFRoZSBhdWRpbyBkYXRhLlxuICAgKiBAcGFyYW0gIHtIb3dsfSAgICAgICAgc2VsZlxuICAgKi9cbiAgdmFyIGRlY29kZUF1ZGlvRGF0YSA9IGZ1bmN0aW9uKGFycmF5YnVmZmVyLCBzZWxmKSB7XG4gICAgLy8gRmlyZSBhIGxvYWQgZXJyb3IgaWYgc29tZXRoaW5nIGJyb2tlLlxuICAgIHZhciBlcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0RlY29kaW5nIGF1ZGlvIGRhdGEgZmFpbGVkLicpO1xuICAgIH07XG5cbiAgICAvLyBMb2FkIHRoZSBzb3VuZCBvbiBzdWNjZXNzLlxuICAgIHZhciBzdWNjZXNzID0gZnVuY3Rpb24oYnVmZmVyKSB7XG4gICAgICBpZiAoYnVmZmVyICYmIHNlbGYuX3NvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNhY2hlW3NlbGYuX3NyY10gPSBidWZmZXI7XG4gICAgICAgIGxvYWRTb3VuZChzZWxmLCBidWZmZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXJyb3IoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgLy8gRGVjb2RlIHRoZSBidWZmZXIgaW50byBhbiBhdWRpbyBzb3VyY2UuXG4gICAgaWYgKHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YS5sZW5ndGggPT09IDEpIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyKS50aGVuKHN1Y2Nlc3MpLmNhdGNoKGVycm9yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIsIHN1Y2Nlc3MsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogU291bmQgaXMgbm93IGxvYWRlZCwgc28gZmluaXNoIHNldHRpbmcgZXZlcnl0aGluZyB1cCBhbmQgZmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqIEBwYXJhbSAge09iamVjdH0gYnVmZmVyIFRoZSBkZWNvZGVkIGJ1ZmZlciBzb3VuZCBzb3VyY2UuXG4gICAqL1xuICB2YXIgbG9hZFNvdW5kID0gZnVuY3Rpb24oc2VsZiwgYnVmZmVyKSB7XG4gICAgLy8gU2V0IHRoZSBkdXJhdGlvbi5cbiAgICBpZiAoYnVmZmVyICYmICFzZWxmLl9kdXJhdGlvbikge1xuICAgICAgc2VsZi5fZHVyYXRpb24gPSBidWZmZXIuZHVyYXRpb247XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgIGlmIChPYmplY3Qua2V5cyhzZWxmLl9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc2VsZi5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHNlbGYuX2R1cmF0aW9uICogMTAwMF19O1xuICAgIH1cblxuICAgIC8vIEZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZCcpO1xuICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgYXVkaW8gY29udGV4dCB3aGVuIGF2YWlsYWJsZSwgb3Igc3dpdGNoIHRvIEhUTUw1IEF1ZGlvIG1vZGUuXG4gICAqL1xuICB2YXIgc2V0dXBBdWRpb0NvbnRleHQgPSBmdW5jdGlvbigpIHtcbiAgICAvLyBJZiB3ZSBoYXZlIGFscmVhZHkgZGV0ZWN0ZWQgdGhhdCBXZWIgQXVkaW8gaXNuJ3Qgc3VwcG9ydGVkLCBkb24ndCBydW4gdGhpcyBzdGVwIGFnYWluLlxuICAgIGlmICghSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvIGFuZCBzZXR1cCB0aGUgQXVkaW9Db250ZXh0IGlmIHdlIGFyZS5cbiAgICB0cnkge1xuICAgICAgaWYgKHR5cGVvZiBBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgQXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB3ZWJraXRBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgd2Via2l0QXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gY2F0Y2goZSkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgYXVkaW8gY29udGV4dCBjcmVhdGlvbiBzdGlsbCBmYWlsZWQsIHNldCB1c2luZyB3ZWIgYXVkaW8gdG8gZmFsc2UuXG4gICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgd2VidmlldyBpcyBiZWluZyB1c2VkIG9uIGlPUzggb3IgZWFybGllciAocmF0aGVyIHRoYW4gdGhlIGJyb3dzZXIpLlxuICAgIC8vIElmIGl0IGlzLCBkaXNhYmxlIFdlYiBBdWRpbyBhcyBpdCBjYXVzZXMgY3Jhc2hpbmcuXG4gICAgdmFyIGlPUyA9ICgvaVAoaG9uZXxvZHxhZCkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IucGxhdGZvcm0pKTtcbiAgICB2YXIgYXBwVmVyc2lvbiA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLmFwcFZlcnNpb24ubWF0Y2goL09TIChcXGQrKV8oXFxkKylfPyhcXGQrKT8vKTtcbiAgICB2YXIgdmVyc2lvbiA9IGFwcFZlcnNpb24gPyBwYXJzZUludChhcHBWZXJzaW9uWzFdLCAxMCkgOiBudWxsO1xuICAgIGlmIChpT1MgJiYgdmVyc2lvbiAmJiB2ZXJzaW9uIDwgOSkge1xuICAgICAgdmFyIHNhZmFyaSA9IC9zYWZhcmkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgaWYgKEhvd2xlci5fbmF2aWdhdG9yICYmICFzYWZhcmkpIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYW5kIGV4cG9zZSB0aGUgbWFzdGVyIEdhaW5Ob2RlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvICh1c2VmdWwgZm9yIHBsdWdpbnMgb3IgYWR2YW5jZWQgdXNhZ2UpLlxuICAgIGlmIChIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4gPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKEhvd2xlci5fbXV0ZWQgPyAwIDogSG93bGVyLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uY29ubmVjdChIb3dsZXIuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ydW4gdGhlIHNldHVwIG9uIEhvd2xlci5cbiAgICBIb3dsZXIuX3NldHVwKCk7XG4gIH07XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIEFNRCAoQXN5bmNocm9ub3VzIE1vZHVsZSBEZWZpbml0aW9uKSBsaWJyYXJpZXMgc3VjaCBhcyByZXF1aXJlLmpzLlxuICBpZiAodHlwZW9mIGRlZmluZSA9PT0gJ2Z1bmN0aW9uJyAmJiBkZWZpbmUuYW1kKSB7XG4gICAgZGVmaW5lKFtdLCBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIEhvd2xlcjogSG93bGVyLFxuICAgICAgICBIb3dsOiBIb3dsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIENvbW1vbkpTIGxpYnJhcmllcyBzdWNoIGFzIGJyb3dzZXJpZnkuXG4gIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBleHBvcnRzLkhvd2xlciA9IEhvd2xlcjtcbiAgICBleHBvcnRzLkhvd2wgPSBIb3dsO1xuICB9XG5cbiAgLy8gQWRkIHRvIGdsb2JhbCBpbiBOb2RlLmpzIChmb3IgdGVzdGluZywgZXRjKS5cbiAgaWYgKHR5cGVvZiBnbG9iYWwgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZ2xvYmFsLkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICBnbG9iYWwuSG93bGVyID0gSG93bGVyO1xuICAgIGdsb2JhbC5Ib3dsID0gSG93bDtcbiAgICBnbG9iYWwuU291bmQgPSBTb3VuZDtcbiAgfSBlbHNlIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykgeyAgLy8gRGVmaW5lIGdsb2JhbGx5IGluIGNhc2UgQU1EIGlzIG5vdCBhdmFpbGFibGUgb3IgdW51c2VkLlxuICAgIHdpbmRvdy5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgd2luZG93Lkhvd2xlciA9IEhvd2xlcjtcbiAgICB3aW5kb3cuSG93bCA9IEhvd2w7XG4gICAgd2luZG93LlNvdW5kID0gU291bmQ7XG4gIH1cbn0pKCk7XG5cblxuLyohXG4gKiAgU3BhdGlhbCBQbHVnaW4gLSBBZGRzIHN1cHBvcnQgZm9yIHN0ZXJlbyBhbmQgM0QgYXVkaW8gd2hlcmUgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZC5cbiAqICBcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8vIFNldHVwIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fcG9zID0gWzAsIDAsIDBdO1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9vcmllbnRhdGlvbiA9IFswLCAwLCAtMSwgMCwgMSwgMF07XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgbWV0aG9kIHRvIHVwZGF0ZSB0aGUgc3RlcmVvIHBhbm5pbmcgcG9zaXRpb24gb2YgYWxsIGN1cnJlbnQgSG93bHMuXG4gICAqIEZ1dHVyZSBIb3dscyB3aWxsIG5vdCB1c2UgdGhpcyB2YWx1ZSB1bmxlc3MgZXhwbGljaXRseSBzZXQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEByZXR1cm4ge0hvd2xlci9OdW1iZXJ9ICAgICBTZWxmIG9yIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCB1cGRhdGUgdGhlaXIgc3RlcmVvIHBhbm5pbmcuXG4gICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICBzZWxmLl9ob3dsc1tpXS5zdGVyZW8ocGFuKTtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyIGluIDNEIGNhcnRlc2lhbiBzcGFjZS4gU291bmRzIHVzaW5nXG4gICAqIDNEIHBvc2l0aW9uIHdpbGwgYmUgcmVsYXRpdmUgdG8gdGhlIGxpc3RlbmVyJ3MgcG9zaXRpb24uXG4gICAqIEBwYXJhbSAge051bWJlcn0geCBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiBUaGUgei1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICBTZWxmIG9yIGN1cnJlbnQgbGlzdGVuZXIgcG9zaXRpb24uXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHopIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1sxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzJdIDogejtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWC5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblkuc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25aLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRQb3NpdGlvbihzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIHNwYWNlLlxuICAgKiBBIGZyb250IGFuZCB1cCB2ZWN0b3IgbXVzdCBiZSBwcm92aWRlZC4gVGhlIGZyb250IGlzIHRoZSBkaXJlY3Rpb24gdGhlXG4gICAqIGZhY2Ugb2YgdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nLCBhbmQgdXAgaXMgdGhlIGRpcmVjdGlvbiB0aGUgdG9wIG9mIHRoZVxuICAgKiBsaXN0ZW5lciBpcyBwb2ludGluZy4gVGh1cywgdGhlc2UgdmFsdWVzIGFyZSBleHBlY3RlZCB0byBiZSBhdCByaWdodCBhbmdsZXNcbiAgICogZnJvbSBlYWNoIG90aGVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHhVcCBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5VXAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0gelVwIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgb3JpZW50YXRpb24gdmVjdG9ycy5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB2YXIgb3IgPSBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBvclsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gb3JbMl0gOiB6O1xuICAgIHhVcCA9ICh0eXBlb2YgeFVwICE9PSAnbnVtYmVyJykgPyBvclszXSA6IHhVcDtcbiAgICB5VXAgPSAodHlwZW9mIHlVcCAhPT0gJ251bWJlcicpID8gb3JbNF0gOiB5VXA7XG4gICAgelVwID0gKHR5cGVvZiB6VXAgIT09ICdudW1iZXInKSA/IG9yWzVdIDogelVwO1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgeiwgeFVwLCB5VXAsIHpVcF07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYLnNldFRhcmdldEF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWS5zZXRUYXJnZXRBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFouc2V0VGFyZ2V0QXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWC5zZXRUYXJnZXRBdFRpbWUoeFVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFkuc2V0VGFyZ2V0QXRUaW1lKHlVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBaLnNldFRhcmdldEF0VGltZSh6VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIG9yO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBvLm9yaWVudGF0aW9uIHx8IFsxLCAwLCAwXTtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IG8uc3RlcmVvIHx8IG51bGw7XG4gICAgICBzZWxmLl9wb3MgPSBvLnBvcyB8fCBudWxsO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IDAsXG4gICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogJ2ludmVyc2UnLFxuICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IDEwMDAwLFxuICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6ICdIUlRGJyxcbiAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiAxLFxuICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IDFcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uc3RlcmVvID0gby5vbnN0ZXJlbyA/IFt7Zm46IG8ub25zdGVyZW99XSA6IFtdO1xuICAgICAgc2VsZi5fb25wb3MgPSBvLm9ucG9zID8gW3tmbjogby5vbnBvc31dIDogW107XG4gICAgICBzZWxmLl9vbm9yaWVudGF0aW9uID0gby5vbm9yaWVudGF0aW9uID8gW3tmbjogby5vbm9yaWVudGF0aW9ufV0gOiBbXTtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzLCBvKTtcbiAgICB9O1xuICB9KShIb3dsLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgc3RlcmVvIHBhbm5pbmcgb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBhbGwgaW4gdGhlIGdyb3VwLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiAgQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4sIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugc3RlcmVvIHBhbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnc3RlcmVvJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0ZXJlbyhwYW4sIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBQYW5uZXJTdGVyZW9Ob2RlIHN1cHBvcnQgYW5kIGZhbGxiYWNrIHRvIFBhbm5lck5vZGUgaWYgaXQgZG9lc24ndCBleGlzdC5cbiAgICB2YXIgcGFubmVyVHlwZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIgPT09ICd1bmRlZmluZWQnKSA/ICdzcGF0aWFsJyA6ICdzdGVyZW8nO1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgc2VsZi5fcG9zID0gW3BhbiwgMCwgMF07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fc3RlcmVvO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3RyZW8gcGFubmluZyBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9zdGVyZW8gPSBwYW47XG4gICAgICAgICAgc291bmQuX3BvcyA9IFtwYW4sIDAsIDBdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBJZiB3ZSBhcmUgZmFsbGluZyBiYWNrLCBtYWtlIHN1cmUgdGhlIHBhbm5pbmdNb2RlbCBpcyBlcXVhbHBvd2VyLlxuICAgICAgICAgICAgc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsID0gJ2VxdWFscG93ZXInO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgIXNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCBwYW5uZXJUeXBlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHBhbm5lclR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihwYW4sIDAsIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0ZXJlbycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9zdGVyZW87XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgM0Qgc3BhdGlhbCBwb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGdyb3VwIHJlbGF0aXZlIHRvIHRoZSBnbG9iYWwgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBwb3NpdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwb3NpdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAncG9zJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnBvcyh4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gMCA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gLTAuNSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBwb3NpdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BvcycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9wb3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBhdWRpbyBzb3VyY2UgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBjb29yZGluYXRlXG4gICAqIHNwYWNlLiBEZXBlbmRpbmcgb24gaG93IGRpcmVjdGlvbiB0aGUgc291bmQgaXMsIGJhc2VkIG9uIHRoZSBgY29uZWAgYXR0cmlidXRlcyxcbiAgICogYSBzb3VuZCBwb2ludGluZyBhd2F5IGZyb20gdGhlIGxpc3RlbmVyIGNhbiBiZSBxdWlldCBvciBzaWxlbnQuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBvcmllbnRhdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIG9yaWVudGF0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdvcmllbnRhdGlvbicsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5vcmllbnRhdGlvbih4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzJdIDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX29yaWVudGF0aW9uO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBvcmllbnRhdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lcikge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ29yaWVudGF0aW9uJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX29yaWVudGF0aW9uO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBhbm5lciBub2RlJ3MgYXR0cmlidXRlcyBmb3IgYSBzb3VuZCBvciBncm91cCBvZiBzb3VuZHMuXG4gICAqIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGwgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgKiAgIHBhbm5lckF0dHIoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKG8pIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAqICAgcGFubmVyQXR0cihvLCBpZCkgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAqXG4gICAqICAgQXR0cmlidXRlczpcbiAgICogICAgIGNvbmVJbm5lckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgaW5zaWRlIG9mIHdoaWNoIHRoZXJlIHdpbGwgYmUgbm8gdm9sdW1lIHJlZHVjdGlvbi5cbiAgICogICAgIGNvbmVPdXRlckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgb3V0c2lkZSBvZiB3aGljaCB0aGUgdm9sdW1lIHdpbGwgYmUgcmVkdWNlZCB0byBhIGNvbnN0YW50IHZhbHVlIG9mIGBjb25lT3V0ZXJHYWluYC5cbiAgICogICAgIGNvbmVPdXRlckdhaW4gLSAoMCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyB0aGUgZ2FpbiBvdXRzaWRlIG9mIHRoZVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGBjb25lT3V0ZXJBbmdsZWAuIEl0IGlzIGEgbGluZWFyIHZhbHVlIGluIHRoZSByYW5nZSBgWzAsIDFdYC5cbiAgICogICAgIGRpc3RhbmNlTW9kZWwgLSAoJ2ludmVyc2UnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgYWxnb3JpdGhtIHVzZWQgdG8gcmVkdWNlIHZvbHVtZSBhcyBhdWRpbyBtb3ZlcyBhd2F5IGZyb21cbiAgICogICAgICAgICAgICAgICAgICAgICBsaXN0ZW5lci4gQ2FuIGJlIGBsaW5lYXJgLCBgaW52ZXJzZWAgb3IgYGV4cG9uZW50aWFsLlxuICAgKiAgICAgbWF4RGlzdGFuY2UgLSAoMTAwMDAgYnkgZGVmYXVsdCkgVGhlIG1heGltdW0gZGlzdGFuY2UgYmV0d2VlbiBzb3VyY2UgYW5kIGxpc3RlbmVyLCBhZnRlciB3aGljaCB0aGUgdm9sdW1lXG4gICAqICAgICAgICAgICAgICAgICAgIHdpbGwgbm90IGJlIHJlZHVjZWQgYW55IGZ1cnRoZXIuXG4gICAqICAgICByZWZEaXN0YW5jZSAtICgxIGJ5IGRlZmF1bHQpIEEgcmVmZXJlbmNlIGRpc3RhbmNlIGZvciByZWR1Y2luZyB2b2x1bWUgYXMgc291cmNlIG1vdmVzIGZ1cnRoZXIgZnJvbSB0aGUgbGlzdGVuZXIuXG4gICAqICAgICAgICAgICAgICAgICAgIFRoaXMgaXMgc2ltcGx5IGEgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBoYXMgYSBkaWZmZXJlbnQgZWZmZWN0IGRlcGVuZGluZyBvbiB3aGljaCBtb2RlbFxuICAgKiAgICAgICAgICAgICAgICAgICBpcyB1c2VkIGFuZCB0aGUgc2NhbGUgb2YgeW91ciBjb29yZGluYXRlcy4gR2VuZXJhbGx5LCB2b2x1bWUgd2lsbCBiZSBlcXVhbCB0byAxIGF0IHRoaXMgZGlzdGFuY2UuXG4gICAqICAgICByb2xsb2ZmRmFjdG9yIC0gKDEgYnkgZGVmYXVsdCkgSG93IHF1aWNrbHkgdGhlIHZvbHVtZSByZWR1Y2VzIGFzIHNvdXJjZSBtb3ZlcyBmcm9tIGxpc3RlbmVyLiBUaGlzIGlzIHNpbXBseSBhXG4gICAqICAgICAgICAgICAgICAgICAgICAgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBjYW4gYmUgaW4gdGhlIHJhbmdlIG9mIGBbMCwgMV1gIHdpdGggYGxpbmVhcmAgYW5kIGBbMCwgXHUyMjFFXWBcbiAgICogICAgICAgICAgICAgICAgICAgICB3aXRoIGBpbnZlcnNlYCBhbmQgYGV4cG9uZW50aWFsYC5cbiAgICogICAgIHBhbm5pbmdNb2RlbCAtICgnSFJURicgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyB3aGljaCBzcGF0aWFsaXphdGlvbiBhbGdvcml0aG0gaXMgdXNlZCB0byBwb3NpdGlvbiBhdWRpby5cbiAgICogICAgICAgICAgICAgICAgICAgICBDYW4gYmUgYEhSVEZgIG9yIGBlcXVhbHBvd2VyYC5cbiAgICpcbiAgICogQHJldHVybiB7SG93bC9PYmplY3R9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHBhbm5lciBhdHRyaWJ1dGVzLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucGFubmVyQXR0ciA9IGZ1bmN0aW9uKCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcbiAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICB2YXIgbywgaWQsIHNvdW5kO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgcmV0dXJuIHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnb2JqZWN0Jykge1xuICAgICAgICBvID0gYXJnc1swXTtcblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3UncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBpZiAoIW8ucGFubmVyQXR0cikge1xuICAgICAgICAgICAgby5wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogby5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IG8uY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IG8uY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogby5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgICBtYXhEaXN0YW5jZTogby5tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcmVmRGlzdGFuY2U6IG8ucmVmRGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IG8ucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgICAgcGFubmluZ01vZGVsOiBvLnBhbm5pbmdNb2RlbFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlIDogc2VsZi5fY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgOiBzZWxmLl9jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiA6IHNlbGYuX2NvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgOiBzZWxmLl9kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLm1heERpc3RhbmNlIDogc2VsZi5fbWF4RGlzdGFuY2UsXG4gICAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgOiBzZWxmLl9yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciA6IHNlbGYuX3JvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgOiBzZWxmLl9wYW5uaW5nTW9kZWxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcGFubmVyQXR0ciA6IHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgbyA9IGFyZ3NbMF07XG4gICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGhlIHZhbHVlcyBvZiB0aGUgc3BlY2lmaWVkIHNvdW5kcy5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAvLyBNZXJnZSB0aGUgbmV3IHZhbHVlcyBpbnRvIHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHBhID0gc291bmQuX3Bhbm5lckF0dHI7XG4gICAgICAgIHBhID0ge1xuICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogcGEuY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiBwYS5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IHBhLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiBwYS5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogcGEubWF4RGlzdGFuY2UsXG4gICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiBwYS5yZWZEaXN0YW5jZSxcbiAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IHBhLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiBwYS5wYW5uaW5nTW9kZWxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgaWYgb25lIGRvZXNuJ3QgYWxyZWFkeSBleGlzdC5cbiAgICAgICAgdmFyIHBhbm5lciA9IHNvdW5kLl9wYW5uZXI7XG4gICAgICAgIGlmICghcGFubmVyKSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlLlxuICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgIHBhbm5lciA9IHNvdW5kLl9wYW5uZXJcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFubmVyIHZhbHVlcyBvciBjcmVhdGUgYSBuZXcgcGFubmVyIGlmIG5vbmUgZXhpc3RzLlxuICAgICAgICBwYW5uZXIuY29uZUlubmVyQW5nbGUgPSBwYS5jb25lSW5uZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gcGEuY29uZU91dGVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJHYWluID0gcGEuY29uZU91dGVyR2FpbjtcbiAgICAgICAgcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBwYS5kaXN0YW5jZU1vZGVsO1xuICAgICAgICBwYW5uZXIubWF4RGlzdGFuY2UgPSBwYS5tYXhEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJlZkRpc3RhbmNlID0gcGEucmVmRGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yb2xsb2ZmRmFjdG9yID0gcGEucm9sbG9mZkZhY3RvcjtcbiAgICAgICAgcGFubmVyLnBhbm5pbmdNb2RlbCA9IHBhLnBhbm5pbmdNb2RlbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBTb3VuZCBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgU291bmQgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUgU291bmQncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgX3N1cGVyLmNhbGwodGhpcyk7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBPdmVycmlkZSB0aGUgU291bmQucmVzZXQgbWV0aG9kIHRvIGNsZWFuIHVwIHByb3BlcnRpZXMgZnJvbSB0aGUgc3BhdGlhbCBwbHVnaW4uXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgU291bmQgcmVzZXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5yZXNldCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgc3BhdGlhbCBwbHVnaW4gcHJvcGVydGllcyBvbiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bhbm5lcikge1xuICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBwYW5uZXIuXG4gICAgICAgIHNlbGYuX3Bhbm5lci5kaXNjb25uZWN0KDApO1xuICAgICAgICBzZWxmLl9wYW5uZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIHBhcmVudC5fcmVmcmVzaEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcGxldGUgcmVzZXR0aW5nIG9mIHRoZSBzb3VuZC5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzKTtcbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUucmVzZXQpO1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGFuZCBzYXZlIGl0IG9uIHRoZSBzb3VuZC5cbiAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFNwZWNpZmljIHNvdW5kIHRvIHNldHVwIHBhbm5pbmcgb24uXG4gICAqIEBwYXJhbSB7U3RyaW5nfSB0eXBlIFR5cGUgb2YgcGFubmVyIHRvIGNyZWF0ZTogJ3N0ZXJlbycgb3IgJ3NwYXRpYWwnLlxuICAgKi9cbiAgdmFyIHNldHVwUGFubmVyID0gZnVuY3Rpb24oc291bmQsIHR5cGUpIHtcbiAgICB0eXBlID0gdHlwZSB8fCAnc3BhdGlhbCc7XG5cbiAgICAvLyBDcmVhdGUgdGhlIG5ldyBwYW5uZXIgbm9kZS5cbiAgICBpZiAodHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVQYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZUlubmVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyR2FpbiA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW47XG4gICAgICBzb3VuZC5fcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsO1xuICAgICAgc291bmQuX3Bhbm5lci5tYXhEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLm1heERpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yZWZEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLnJlZkRpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yb2xsb2ZmRmFjdG9yID0gc291bmQuX3Bhbm5lckF0dHIucm9sbG9mZkZhY3RvcjtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFubmluZ01vZGVsID0gc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsO1xuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihzb3VuZC5fcG9zWzBdLCBzb3VuZC5fcG9zWzFdLCBzb3VuZC5fcG9zWzJdKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oc291bmQuX29yaWVudGF0aW9uWzBdLCBzb3VuZC5fb3JpZW50YXRpb25bMV0sIHNvdW5kLl9vcmllbnRhdGlvblsyXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUoc291bmQuX3N0ZXJlbywgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgfVxuXG4gICAgc291bmQuX3Bhbm5lci5jb25uZWN0KHNvdW5kLl9ub2RlKTtcblxuICAgIC8vIFVwZGF0ZSB0aGUgY29ubmVjdGlvbnMuXG4gICAgaWYgKCFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICBzb3VuZC5fcGFyZW50LnBhdXNlKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQsIHRydWUpO1xuICAgIH1cbiAgfTtcbn0pKCk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGNyZWF0ZURlZmF1bHRTZXR0aW5ncywgY3JlYXRlUGxheWVyQ29uZmlnIH0gZnJvbSAnLi9jb25zdGFudHMnO1xuaW1wb3J0IHsgbG9hZEN1c3RvbUV2ZW50cywgbG9hZFNhdmVkU2V0dGluZ3MgfSBmcm9tICcuL3BsYXRmb3JtJztcbmltcG9ydCB7IFN1Z29yb2t1U2NlbmUzRCB9IGZyb20gJy4vc2NlbmUzZCc7XG5pbXBvcnQgeyBTdWdvcm9rdUVuZ2luZSB9IGZyb20gJy4vc3Vnb3Jva3VFbmdpbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU2V0dGluZ3MgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFN1Z29yb2t1VUkgfSBmcm9tICcuL3VpJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSBhcyBIVE1MRWxlbWVudDtcblxuICBjb25zdCBzY2VuZTNkID0gbmV3IFN1Z29yb2t1U2NlbmUzRChjYW52YXMpO1xuICBjb25zdCBpbml0aWFsU2V0dGluZ3MgPSBjcmVhdGVEZWZhdWx0U2V0dGluZ3MoKTtcblxuICBsZXQgdWk6IFN1Z29yb2t1VUk7XG4gIGNvbnN0IGVuZ2luZSA9IG5ldyBTdWdvcm9rdUVuZ2luZShzY2VuZTNkLCBpbml0aWFsU2V0dGluZ3MsICgpID0+IHtcbiAgICB1aT8ucmVuZGVyKCk7XG4gIH0pO1xuICB1aSA9IG5ldyBTdWdvcm9rdVVJKHVpUm9vdCwgZW5naW5lLCBzY2VuZTNkKTtcblxuICAvLyBTeW5jIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyB0ZXN0aW5nIGFuZCBpbnNwZWN0aW9uXG4gIGNvbnN0IHN5bmNXaW5kb3dHYW1lID0gKCkgPT4ge1xuICAgIGNvbnN0IGFjdGl2ZSA9IGVuZ2luZS5nZXRBY3RpdmVQbGF5ZXIoKTtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogZW5naW5lLmdldFNjcmVlbigpLFxuICAgICAgICBzY29yZTogYWN0aXZlPy5wb2ludHMgPz8gMCxcbiAgICAgICAgbGl2ZXM6IGVuZ2luZS5nZXRTZXR0aW5ncygpLnBsYXllckNvdW50LFxuICAgICAgICBwbGF5ZXI6IGFjdGl2ZVxuICAgICAgICAgID8ge1xuICAgICAgICAgICAgICBpbmRleDogYWN0aXZlLmluZGV4LFxuICAgICAgICAgICAgICBuYW1lOiBhY3RpdmUubmFtZSxcbiAgICAgICAgICAgICAgcG9zaXRpb246IGFjdGl2ZS5wb3NpdGlvbixcbiAgICAgICAgICAgICAgcG9pbnRzOiBhY3RpdmUucG9pbnRzLFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDogbnVsbCxcbiAgICAgICAgdHVyblBoYXNlOiBlbmdpbmUuZ2V0VHVyblBoYXNlKCksXG4gICAgICAgIHRpbGVDb3VudDogZW5naW5lLmdldFNldHRpbmdzKCkudGlsZUNvdW50LFxuICAgICAgICBwbGF5ZXJDb3VudDogZW5naW5lLmdldFNldHRpbmdzKCkucGxheWVyQ291bnQsXG4gICAgICAgIGZpbmlzaGVkQ291bnQ6IGVuZ2luZS5nZXRGaW5pc2hlZENvdW50KCksXG4gICAgICAgIGxhc3RSb2xsOiBlbmdpbmUuZ2V0TGFzdFJvbGwoKSxcbiAgICAgICAgZXhhY3RHb2FsOiBlbmdpbmUuZ2V0U2V0dGluZ3MoKS5leGFjdEdvYWwsXG4gICAgICAgIGVxdWFsaXplSm9pblJvbGxzOiBlbmdpbmUuZ2V0U2V0dGluZ3MoKS5lcXVhbGl6ZUpvaW5Sb2xscyxcbiAgICAgICAgcmVtYWluaW5nQ2F0Y2hVcFJvbGxzOiBhY3RpdmUgPyBlbmdpbmUuZ2V0UmVtYWluaW5nQ2F0Y2hVcFJvbGxzKGFjdGl2ZSkgOiAwLFxuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgZW5naW5lLnNpbShzZWNvbmRzKTtcbiAgICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgZW5naW5lLnBhdXNlKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBlbmdpbmUucmVzdW1lKCk7XG4gICAgICB9LFxuICAgICAgcm9sbERpY2UoKSB7XG4gICAgICAgIGVuZ2luZS5yb2xsRGljZSgpO1xuICAgICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9O1xuXG4gIHN5bmNXaW5kb3dHYW1lKCk7XG4gIHVpLnJlbmRlcigpO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyAoU3BhY2UvRW50ZXIgdG8gcm9sbCBkaWNlLCBDIHRvIHRvZ2dsZSBjYW1lcmEpXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBjb25zdCB0YWcgPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQgfCBudWxsKT8udGFnTmFtZTtcbiAgICBpZiAodGFnID09PSAnSU5QVVQnIHx8IHRhZyA9PT0gJ1RFWFRBUkVBJyB8fCB0YWcgPT09ICdTRUxFQ1QnKSByZXR1cm47XG4gICAgaWYgKGVuZ2luZS5nZXRTY3JlZW4oKSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGVuZ2luZS5yb2xsRGljZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlDJykge1xuICAgICAgICBjb25zdCBuZXh0ID0gc2NlbmUzZC5nZXRDYW1lcmFNb2RlKCkgPT09ICdmb2xsb3cnID8gJ292ZXJ2aWV3JyA6ICdmb2xsb3cnO1xuICAgICAgICBzY2VuZTNkLnNldENhbWVyYU1vZGUobmV4dCk7XG4gICAgICAgIHVpLnJlbmRlcigpO1xuICAgICAgfVxuICAgIH1cbiAgfSk7XG5cbiAgLy8gTG9hZCAzRCBHTEIgYXNzZXRzICsgdGV4dHVyZXMgKyBzYXZlZCBjdXN0b20gZXZlbnRzIGluIHRoZSBiYWNrZ3JvdW5kIHdpdGhvdXQgYmxvY2tpbmcgc3RhcnR1cFxuICB2b2lkIChhc3luYyAoKSA9PiB7XG4gICAgYXdhaXQgc2NlbmUzZC5sb2FkQXNzZXRzKCk7XG4gICAgZW5naW5lLnJlYnVpbGRCb2FyZFByZXZpZXcoKTtcbiAgICBlbmdpbmUucmVzZXRNYXRjaChmYWxzZSk7XG5cbiAgICB0cnkge1xuICAgICAgY29uc3QgW2N1c3RvbUV2ZW50cywgc2F2ZWRdID0gYXdhaXQgUHJvbWlzZS5hbGwoW2xvYWRDdXN0b21FdmVudHMoKSwgbG9hZFNhdmVkU2V0dGluZ3MoKV0pO1xuICAgICAgaWYgKGN1c3RvbUV2ZW50cy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGVuZ2luZS5zZXRDdXN0b21FdmVudHMoY3VzdG9tRXZlbnRzKTtcbiAgICAgIH1cbiAgICAgIGlmIChzYXZlZCAmJiBlbmdpbmUuZ2V0U2NyZWVuKCkgPT09ICd0aXRsZScpIHtcbiAgICAgICAgY29uc3QgbWVyZ2VkOiBHYW1lU2V0dGluZ3MgPSB7XG4gICAgICAgICAgLi4uaW5pdGlhbFNldHRpbmdzLFxuICAgICAgICAgIC4uLnNhdmVkLFxuICAgICAgICAgIHBsYXllckNvdW50OiBNYXRoLm1heCgyLCBNYXRoLm1pbigxMDAsIE51bWJlcihzYXZlZC5wbGF5ZXJDb3VudCkgfHwgaW5pdGlhbFNldHRpbmdzLnBsYXllckNvdW50KSksXG4gICAgICAgICAgdGlsZUNvdW50OiBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTAwLCBOdW1iZXIoc2F2ZWQudGlsZUNvdW50KSB8fCBpbml0aWFsU2V0dGluZ3MudGlsZUNvdW50KSksXG4gICAgICAgICAgZXhhY3RHb2FsOiB0eXBlb2Ygc2F2ZWQuZXhhY3RHb2FsID09PSAnYm9vbGVhbicgPyBzYXZlZC5leGFjdEdvYWwgOiBpbml0aWFsU2V0dGluZ3MuZXhhY3RHb2FsLFxuICAgICAgICAgIGVxdWFsaXplSm9pblJvbGxzOlxuICAgICAgICAgICAgdHlwZW9mIHNhdmVkLmVxdWFsaXplSm9pblJvbGxzID09PSAnYm9vbGVhbidcbiAgICAgICAgICAgICAgPyBzYXZlZC5lcXVhbGl6ZUpvaW5Sb2xsc1xuICAgICAgICAgICAgICA6IGluaXRpYWxTZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscyxcbiAgICAgICAgICBwbGF5ZXJzOiBBcnJheS5pc0FycmF5KHNhdmVkLnBsYXllcnMpICYmIHNhdmVkLnBsYXllcnMubGVuZ3RoID49IDJcbiAgICAgICAgICAgID8gc2F2ZWQucGxheWVyc1xuICAgICAgICAgICAgOiBpbml0aWFsU2V0dGluZ3MucGxheWVycyxcbiAgICAgICAgfTtcbiAgICAgICAgd2hpbGUgKG1lcmdlZC5wbGF5ZXJzLmxlbmd0aCA8IG1lcmdlZC5wbGF5ZXJDb3VudCkge1xuICAgICAgICAgIG1lcmdlZC5wbGF5ZXJzLnB1c2goY3JlYXRlUGxheWVyQ29uZmlnKG1lcmdlZC5wbGF5ZXJzLmxlbmd0aCkpO1xuICAgICAgICB9XG4gICAgICAgIGVuZ2luZS51cGRhdGVTZXR0aW5ncyhtZXJnZWQpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBmYWxsYmFjayB0byBkZWZhdWx0c1xuICAgIH1cblxuICAgIHVpLnJlbmRlcigpO1xuICB9KSgpO1xuXG4gIGNvbnN0IHRpbWVyID0gbmV3IFRIUkVFLlRpbWVyKCk7XG4gIGNvbnN0IGFuaW1hdGUgPSAodGltZTogbnVtYmVyKSA9PiB7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGFuaW1hdGUpO1xuICAgIHRpbWVyLnVwZGF0ZSh0aW1lKTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHRpbWVyLmdldERlbHRhKCksIDAuMDUpO1xuICAgIGVuZ2luZS5zdGVwKGR0LCBmYWxzZSk7XG4gICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICBzY2VuZTNkLnJlbmRlcigpO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IHsgSG93bCwgSG93bGVyIH0gZnJvbSAnaG93bGVyJztcblxudHlwZSBTZnhLZXkgPSAnY2xpY2snIHwgJ2hvcCcgfCAnZGljZScgfCAnZ29vZCcgfCAnYmFkJyB8ICdib3VuY2UnIHwgJ2dvYWwnO1xuXG5jbGFzcyBBdWRpb01hbmFnZXIge1xuICBwcml2YXRlIGJnbTogSG93bCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNmeDogUGFydGlhbDxSZWNvcmQ8U2Z4S2V5LCBIb3dsPj4gPSB7fTtcbiAgcHJpdmF0ZSBtdXRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmdtKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYmdtID0gbmV3IEhvd2woe1xuICAgICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbS53YXYnXSxcbiAgICAgICAgbG9vcDogdHJ1ZSxcbiAgICAgICAgdm9sdW1lOiAwLjI0LFxuICAgICAgICBwcmVsb2FkOiB0cnVlLFxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IHNmeERlZnM6IFJlY29yZDxTZnhLZXksIHsgc3JjOiBzdHJpbmc7IHZvbDogbnVtYmVyIH0+ID0ge1xuICAgICAgICBjbGljazogeyBzcmM6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2Jywgdm9sOiAwLjQ1IH0sXG4gICAgICAgIGhvcDogeyBzcmM6ICdhc3NldHMvYXVkaW8vaG9wLndhdicsIHZvbDogMC40MiB9LFxuICAgICAgICBkaWNlOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9kaWNlX3JvbGwud2F2Jywgdm9sOiAwLjUgfSxcbiAgICAgICAgZ29vZDogeyBzcmM6ICdhc3NldHMvYXVkaW8vZ29vZF9ldmVudC53YXYnLCB2b2w6IDAuNSB9LFxuICAgICAgICBiYWQ6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL2JhZF9ldmVudC53YXYnLCB2b2w6IDAuNDUgfSxcbiAgICAgICAgYm91bmNlOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9ib3VuY2Uud2F2Jywgdm9sOiAwLjQ1IH0sXG4gICAgICAgIGdvYWw6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL2dvYWwud2F2Jywgdm9sOiAwLjU4IH0sXG4gICAgICB9O1xuXG4gICAgICBmb3IgKGNvbnN0IFtrZXksIGRlZl0gb2YgT2JqZWN0LmVudHJpZXMoc2Z4RGVmcykgYXMgQXJyYXk8W1NmeEtleSwgeyBzcmM6IHN0cmluZzsgdm9sOiBudW1iZXIgfV0+KSB7XG4gICAgICAgIHRoaXMuc2Z4W2tleV0gPSBuZXcgSG93bCh7XG4gICAgICAgICAgc3JjOiBbZGVmLnNyY10sXG4gICAgICAgICAgdm9sdW1lOiBkZWYudm9sLFxuICAgICAgICAgIHByZWxvYWQ6IHRydWUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBmYWxsYmFjayBpZiBhdWRpbyBkZWNvZGVyIHVuYXZhaWxhYmxlXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5pbml0KCk7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIGlmIChIb3dsZXIuY3R4ICYmIEhvd2xlci5jdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgICAgdm9pZCBIb3dsZXIuY3R4LnJlc3VtZSgpO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIHJlc3VtZSBmYWlsdXJlXG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMuYmdtICYmICF0aGlzLm11dGVkKSB7XG4gICAgICB0cnkge1xuICAgICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIHBsYXkgZmFpbHVyZVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXkpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tdXRlZCB8fCAhdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLnNmeFtrZXldPy5wbGF5KCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmVcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubXV0ZWQgPSAhdGhpcy5tdXRlZDtcbiAgICB0cnkge1xuICAgICAgSG93bGVyLm11dGUodGhpcy5tdXRlZCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmVcbiAgICB9XG4gICAgaWYgKCF0aGlzLm11dGVkICYmIHRoaXMudW5sb2NrZWQgJiYgdGhpcy5iZ20gJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5iZ20ucGxheSgpO1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubXV0ZWQ7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvTWFuYWdlcigpO1xuIiwgImltcG9ydCB0eXBlIHsgR2FtZVNldHRpbmdzLCBQbGF5ZXJDb25maWcsIFRpbGVFdmVudERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVE9LRU5fQ09MT1JTOiBzdHJpbmdbXSA9IFtcbiAgJyNFODVENEEnLCAvLyBDb3JhbCBSZWRcbiAgJyMyQkI1OUInLCAvLyBNaW50IFRlYWxcbiAgJyMzQjgyRjYnLCAvLyBTa3kgQmx1ZVxuICAnI0Y0QjQxQScsIC8vIFN1bm55IEdvbGRcbiAgJyM5QjVERTUnLCAvLyBMYXZlbmRlciBQdXJwbGVcbiAgJyNGMTVCQjUnLCAvLyBCZXJyeSBQaW5rXG4gICcjMDBCQkY5JywgLy8gQ3lhblxuICAnIzY1QTMwRCcsIC8vIE1lYWRvdyBHcmVlblxuICAnI0ZCODUwMCcsIC8vIFRhbmdlcmluZVxuICAnIzYzNjZGMScsIC8vIEluZGlnb1xuICAnI0VDNDg5OScsIC8vIFJvc2VcbiAgJyMxNEI4QTYnLCAvLyBFbWVyYWxkXG5dO1xuXG5leHBvcnQgY29uc3QgUFJFU0VUX0FWQVRBUlM6IEFycmF5PHsgaWQ6IHN0cmluZzsgbGFiZWw6IHN0cmluZzsgc3ltYm9sOiBzdHJpbmcgfT4gPSBbXG4gIHsgaWQ6ICdzdGFyJywgbGFiZWw6ICdcdTMwQjlcdTMwQkZcdTMwRkMnLCBzeW1ib2w6ICdcdTI2MDUnIH0sXG4gIHsgaWQ6ICdjcm93bicsIGxhYmVsOiAnXHU3MzhCXHU1MUEwJywgc3ltYm9sOiAnXHUyNjVCJyB9LFxuICB7IGlkOiAnY2xvdmVyJywgbGFiZWw6ICdcdTMwQUZcdTMwRURcdTMwRkNcdTMwRDBcdTMwRkMnLCBzeW1ib2w6ICdcdTI2NjMnIH0sXG4gIHsgaWQ6ICdoZWFydCcsIGxhYmVsOiAnXHUzMENGXHUzMEZDXHUzMEM4Jywgc3ltYm9sOiAnXHUyNjY1JyB9LFxuICB7IGlkOiAnZGlhbW9uZCcsIGxhYmVsOiAnXHUzMEMwXHUzMEE0XHUzMEU0Jywgc3ltYm9sOiAnXHUyNjY2JyB9LFxuICB7IGlkOiAnc3BhZGUnLCBsYWJlbDogJ1x1MzBCOVx1MzBEQVx1MzBGQ1x1MzBDOScsIHN5bWJvbDogJ1x1MjY2MCcgfSxcbiAgeyBpZDogJ3N1bicsIGxhYmVsOiAnXHU1OTJBXHU5NjdEJywgc3ltYm9sOiAnXHUyNjAwJyB9LFxuICB7IGlkOiAnbW9vbicsIGxhYmVsOiAnXHU2NzA4Jywgc3ltYm9sOiAnXHUyNjNFJyB9LFxuICB7IGlkOiAnbXVzaWMnLCBsYWJlbDogJ1x1OTdGM1x1N0IyNicsIHN5bWJvbDogJ1x1MjY2QScgfSxcbiAgeyBpZDogJ2Zsb3dlcicsIGxhYmVsOiAnXHUzMEQ1XHUzMEU5XHUzMEVGXHUzMEZDJywgc3ltYm9sOiAnXHUyNzNGJyB9LFxuICB7IGlkOiAnZmxhZycsIGxhYmVsOiAnXHUzMEQ1XHUzMEU5XHUzMEMzXHUzMEIwJywgc3ltYm9sOiAnXHUyNjkxJyB9LFxuICB7IGlkOiAnc3BhcmsnLCBsYWJlbDogJ1x1MzA0RFx1MzA4OVx1MzA4MVx1MzA0RCcsIHN5bWJvbDogJ1x1MjcyNicgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBCVUlMVElOX0VWRU5UUzogVGlsZUV2ZW50RGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ25vcm1hbCcsXG4gICAgbmFtZTogJ1x1OTAxQVx1NUUzOFx1MzBERVx1MzBCOScsXG4gICAgZGVzY3JpcHRpb246ICdcdTMwN0JcdTMwNjNcdTMwNjhcdTRFMDBcdTYwNkZcdTMwMDJcdTcyNzlcdTMwNkJcdTMwQTRcdTMwRDlcdTMwRjNcdTMwQzhcdTMwNkZcdTMwNDJcdTMwOEFcdTMwN0VcdTMwNUJcdTMwOTNcdTMwMDInLFxuICAgIGVmZmVjdFR5cGU6ICdub3JtYWwnLFxuICAgIHZhbHVlOiAwLFxuICAgIGNvbG9yOiAnI0M5QTY3OScsXG4gICAgaWNvbjogJ1x1MzBGQicsXG4gICAgaXNCdWlsdGluOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmd2RfMicsXG4gICAgbmFtZTogJ1x1OEZGRFx1MzA0NFx1OThBOFx1RkYwMTJcdTMwREVcdTMwQjlcdTkwMzJcdTMwODAnLFxuICAgIGRlc2NyaXB0aW9uOiAnXHU1RkMzXHU1NzMwXHUzMDg4XHUzMDQ0XHU4RkZEXHUzMDQ0XHU5OEE4XHUzMDZCXHU0RTU3XHUzMDYzXHUzMDY2Mlx1MzBERVx1MzBCOVx1NTI0RFx1OTAzMlx1RkYwMScsXG4gICAgZWZmZWN0VHlwZTogJ21vdmVfZm9yd2FyZCcsXG4gICAgdmFsdWU6IDIsXG4gICAgY29sb3I6ICcjNjBBNUZBJyxcbiAgICBpY29uOiAnKzInLFxuICAgIGlzQnVpbHRpbjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZndkXzMnLFxuICAgIG5hbWU6ICdcdTMwQzBcdTMwQzNcdTMwQjdcdTMwRTVcdUZGMDEzXHUzMERFXHUzMEI5XHU5MDMyXHUzMDgwJyxcbiAgICBkZXNjcmlwdGlvbjogJ1x1NTE2OFx1OTAxRlx1NTI5Qlx1MzA2N1x1OTlDNlx1MzA1MVx1NjI5Q1x1MzA1MVx1MzA2NjNcdTMwREVcdTMwQjlcdTkwMzJcdTMwODBcdUZGMDEnLFxuICAgIGVmZmVjdFR5cGU6ICdtb3ZlX2ZvcndhcmQnLFxuICAgIHZhbHVlOiAzLFxuICAgIGNvbG9yOiAnIzI1NjNFQicsXG4gICAgaWNvbjogJyszJyxcbiAgICBpc0J1aWx0aW46IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JhY2tfMicsXG4gICAgbmFtZTogJ1x1ODQzRFx1MzA2OFx1MzA1N1x1N0E3NFx1RkYwMTJcdTMwREVcdTMwQjlcdTYyM0JcdTMwOEInLFxuICAgIGRlc2NyaXB0aW9uOiAnXHUzMDQyXHUzMDYzXHVGRjAxXHU4NDNEXHUzMDY4XHUzMDU3XHU3QTc0XHUzMDZCXHUzMDcyXHUzMDYzXHUzMDRCXHUzMDRCXHUzMDYzXHUzMDY2Mlx1MzBERVx1MzBCOVx1NjIzQlx1MzA4Qlx1MjAyNicsXG4gICAgZWZmZWN0VHlwZTogJ21vdmVfYmFjaycsXG4gICAgdmFsdWU6IDIsXG4gICAgY29sb3I6ICcjRjg3MTcxJyxcbiAgICBpY29uOiAnLTInLFxuICAgIGlzQnVpbHRpbjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmFja18zJyxcbiAgICBuYW1lOiAnXHU4RkY3XHU1QjUwXHVGRjAxM1x1MzBERVx1MzBCOVx1NjIzQlx1MzA4QicsXG4gICAgZGVzY3JpcHRpb246ICdcdTkwNTNcdTMwOTJcdTk1OTNcdTkwNTVcdTMwNDhcdTMwNjZcdTMwNTdcdTMwN0VcdTMwNjNcdTMwNUZcdUZGMDEzXHUzMERFXHUzMEI5XHU1RjE1XHUzMDREXHU4RkQ0XHUzMDU5XHUzMDAyJyxcbiAgICBlZmZlY3RUeXBlOiAnbW92ZV9iYWNrJyxcbiAgICB2YWx1ZTogMyxcbiAgICBjb2xvcjogJyNEQzI2MjYnLFxuICAgIGljb246ICctMycsXG4gICAgaXNCdWlsdGluOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6ICdza2lwXzEnLFxuICAgIG5hbWU6ICcxXHU1NkRFXHU0RjExXHUzMDdGJyxcbiAgICBkZXNjcmlwdGlvbjogJ1x1MzA0QVx1ODMzNlx1MzA5Mlx1OThGMlx1MzA5M1x1MzA2N1x1NEUwMFx1NEYxMVx1MzA3Rlx1MzAwMlx1NkIyMVx1MzA2RVx1MzBCRlx1MzBGQ1x1MzBGM1x1MzA2Rlx1MzA0QVx1NEYxMVx1MzA3Rlx1RkYwMScsXG4gICAgZWZmZWN0VHlwZTogJ3NraXBfdHVybicsXG4gICAgdmFsdWU6IDEsXG4gICAgY29sb3I6ICcjQTc4QkZBJyxcbiAgICBpY29uOiAnXHU0RjExJyxcbiAgICBpc0J1aWx0aW46IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvbGxfYWdhaW4nLFxuICAgIG5hbWU6ICdcdTMwODJcdTMwNDYxXHU1NkRFXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHVGRjAxJyxcbiAgICBkZXNjcmlwdGlvbjogJ1x1MzBFOVx1MzBDM1x1MzBBRFx1MzBGQ1x1MzBDMVx1MzBFM1x1MzBGM1x1MzBCOVx1RkYwMVx1N0Q5QVx1MzA1MVx1MzA2Nlx1MzA4Mlx1MzA0NjFcdTU2REVcdTYzMkZcdTMwOENcdTMwOEJcdUZGMDEnLFxuICAgIGVmZmVjdFR5cGU6ICdyb2xsX2FnYWluJyxcbiAgICB2YWx1ZTogMSxcbiAgICBjb2xvcjogJyNGQkJGMjQnLFxuICAgIGljb246ICdcdTUxOEQnLFxuICAgIGlzQnVpbHRpbjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiAncHRzX3BsdXMnLFxuICAgIG5hbWU6ICdcdTMwNEFcdTVCOURcdTc2N0FcdTg5OEJcdUZGMDErMTUwcHQnLFxuICAgIGRlc2NyaXB0aW9uOiAnXHU1QjlEXHU3QkIxXHUzMDkyXHU4OThCXHUzMDY0XHUzMDUxXHUzMDVGXHVGRjAxXHUzMERDXHUzMEZDXHUzMENBXHUzMEI5MTUwXHUzMEREXHUzMEE0XHUzMEYzXHUzMEM4XHU3MzcyXHU1Rjk3XHVGRjAxJyxcbiAgICBlZmZlY3RUeXBlOiAncG9pbnRzJyxcbiAgICB2YWx1ZTogMTUwLFxuICAgIGNvbG9yOiAnIzM0RDM5OScsXG4gICAgaWNvbjogJytQJyxcbiAgICBpc0J1aWx0aW46IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3B0c19taW51cycsXG4gICAgbmFtZTogJ1x1MzA0NFx1MzA1Rlx1MzA1QVx1MzA4OVx1RkYwMS0xMDBwdCcsXG4gICAgZGVzY3JpcHRpb246ICdcdTMwNEFcdTMwNjNcdTMwNjhcdTMwMDFcdTMwQjNcdTMwQTRcdTMwRjNcdTMwOTJcdTg0M0RcdTMwNjhcdTMwNTdcdTMwNjYxMDBcdTMwRERcdTMwQTRcdTMwRjNcdTMwQzhcdTZFMUJcdTVDMTFcdTIwMjYnLFxuICAgIGVmZmVjdFR5cGU6ICdwb2ludHMnLFxuICAgIHZhbHVlOiAtMTAwLFxuICAgIGNvbG9yOiAnI0ZCNzE4NScsXG4gICAgaWNvbjogJy1QJyxcbiAgICBpc0J1aWx0aW46IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RvX3N0YXJ0JyxcbiAgICBuYW1lOiAnXHU2MzJGXHUzMDhBXHU1MUZBXHUzMDU3XHUzMDZCXHU2MjNCXHUzMDhCXHVGRjAxJyxcbiAgICBkZXNjcmlwdGlvbjogJ1x1MzA3RVx1MzA1NVx1MzA0Qlx1MzA2RVx1NTkyN1x1OTAwNlx1OEVFMlx1RkYwMVx1RkYxRlx1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOFx1NTczMFx1NzBCOVx1MzA3RVx1MzA2N1x1NjIzQlx1MzA4Qlx1RkYwMScsXG4gICAgZWZmZWN0VHlwZTogJ2JhY2tfdG9fc3RhcnQnLFxuICAgIHZhbHVlOiAwLFxuICAgIGNvbG9yOiAnIzkzMzNFQScsXG4gICAgaWNvbjogJ1x1NjIzQicsXG4gICAgaXNCdWlsdGluOiB0cnVlLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IERFRkFVTFRfTkFNRVMgPSBbXG4gICdcdTMwNDJcdTMwNEFcdTMwNDQnLCAnXHUzMDZGXHUzMDhCXHUzMDREJywgJ1x1MzA1NVx1MzA0Rlx1MzA4OScsICdcdTMwOENcdTMwOTMnLFxuICAnXHUzMDcyXHUzMDZBXHUzMDVGJywgJ1x1MzA4Nlx1MzA0Nlx1MzA2OCcsICdcdTMwNTNcdTMwNkZcdTMwOEInLCAnXHUzMDVEXHUzMDg5JyxcbiAgJ1x1MzA4MVx1MzA0NCcsICdcdTMwOEFcdTMwNEYnLCAnXHUzMDg2XHUzMDQ0JywgJ1x1MzA0Qlx1MzA2QVx1MzA1RicsXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlUGxheWVyQ29uZmlnKGluZGV4OiBudW1iZXIsIG5hbWVPdmVycmlkZT86IHN0cmluZyk6IFBsYXllckNvbmZpZyB7XG4gIGNvbnN0IGNvbG9yID0gVE9LRU5fQ09MT1JTW2luZGV4ICUgVE9LRU5fQ09MT1JTLmxlbmd0aF07XG4gIGNvbnN0IHByZXNldCA9IFBSRVNFVF9BVkFUQVJTW2luZGV4ICUgUFJFU0VUX0FWQVRBUlMubGVuZ3RoXS5pZDtcbiAgY29uc3QgZmFsbGJhY2tOYW1lID0gaW5kZXggPCBERUZBVUxUX05BTUVTLmxlbmd0aCA/IERFRkFVTFRfTkFNRVNbaW5kZXhdIDogYFx1MzBEN1x1MzBFQ1x1MzBBNFx1MzBFNFx1MzBGQyR7aW5kZXggKyAxfWA7XG4gIHJldHVybiB7XG4gICAgaWQ6IGBwXyR7aW5kZXggKyAxfV8ke01hdGgucmFuZG9tKCkudG9TdHJpbmcoMzYpLnNsaWNlKDIsIDYpfWAsXG4gICAgbmFtZTogbmFtZU92ZXJyaWRlICE9PSB1bmRlZmluZWQgPyBuYW1lT3ZlcnJpZGUgOiBmYWxsYmFja05hbWUsXG4gICAgY29sb3IsXG4gICAgYXZhdGFyUHJlc2V0OiBwcmVzZXQsXG4gICAgYXZhdGFyRGF0YVVybDogbnVsbCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlUmFuZG9tQXNzaWdubWVudHMoXG4gIHRpbGVDb3VudDogbnVtYmVyLFxuICBlbmFibGVkRXZlbnRJZHM6IHN0cmluZ1tdLFxuICByYXRpbzogbnVtYmVyXG4pOiBSZWNvcmQ8bnVtYmVyLCBzdHJpbmc+IHtcbiAgY29uc3QgcG9vbCA9IGVuYWJsZWRFdmVudElkcy5maWx0ZXIoKGlkKSA9PiBpZCAhPT0gJ25vcm1hbCcpO1xuICBjb25zdCBhc3NpZ25tZW50czogUmVjb3JkPG51bWJlciwgc3RyaW5nPiA9IHt9O1xuICBpZiAocG9vbC5sZW5ndGggPT09IDApIHJldHVybiBhc3NpZ25tZW50cztcblxuICAvLyBCdWlsZCB3ZWlnaHRlZCBwb29sIHNvIGhhcnNoIFwiYmFjayB0byBzdGFydFwiIHRpbGVzIGFwcGVhciBzcGFyaW5nbHlcbiAgY29uc3Qgd2VpZ2h0ZWQ6IHN0cmluZ1tdID0gW107XG4gIGZvciAoY29uc3QgaWQgb2YgcG9vbCkge1xuICAgIGNvbnN0IGNvcGllcyA9IGlkID09PSAndG9fc3RhcnQnID8gMSA6IDQ7XG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBjb3BpZXM7IGMrKykge1xuICAgICAgd2VpZ2h0ZWQucHVzaChpZCk7XG4gICAgfVxuICB9XG5cbiAgZm9yIChsZXQgaSA9IDE7IGkgPCB0aWxlQ291bnQ7IGkrKykge1xuICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgcmF0aW8pIHtcbiAgICAgIGNvbnN0IHBpY2sgPSB3ZWlnaHRlZFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiB3ZWlnaHRlZC5sZW5ndGgpXTtcbiAgICAgIGFzc2lnbm1lbnRzW2ldID0gcGljaztcbiAgICB9IGVsc2Uge1xuICAgICAgYXNzaWdubWVudHNbaV0gPSAnbm9ybWFsJztcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGFzc2lnbm1lbnRzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFNldHRpbmdzKCk6IEdhbWVTZXR0aW5ncyB7XG4gIGNvbnN0IHBsYXllckNvdW50ID0gNDtcbiAgY29uc3QgcGxheWVyczogUGxheWVyQ29uZmlnW10gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBwbGF5ZXJDb3VudDsgaSsrKSB7XG4gICAgcGxheWVycy5wdXNoKGNyZWF0ZVBsYXllckNvbmZpZyhpKSk7XG4gIH1cbiAgY29uc3QgdGlsZUNvdW50ID0gMzA7XG4gIGNvbnN0IGVuYWJsZWRFdmVudElkcyA9IEJVSUxUSU5fRVZFTlRTLmZpbHRlcigoZSkgPT4gZS5pZCAhPT0gJ25vcm1hbCcpLm1hcCgoZSkgPT4gZS5pZCk7XG4gIHJldHVybiB7XG4gICAgcGxheWVyQ291bnQsXG4gICAgcGxheWVycyxcbiAgICB0aWxlQ291bnQsXG4gICAgZXhhY3RHb2FsOiB0cnVlLFxuICAgIGVxdWFsaXplSm9pblJvbGxzOiB0cnVlLFxuICAgIHBsYWNlbWVudE1vZGU6ICdyYW5kb20nLFxuICAgIHJhbmRvbUV2ZW50UmF0aW86IDAuNDUsXG4gICAgZW5hYmxlZEV2ZW50SWRzLFxuICAgIHRpbGVBc3NpZ25tZW50czogZ2VuZXJhdGVSYW5kb21Bc3NpZ25tZW50cyh0aWxlQ291bnQsIGVuYWJsZWRFdmVudElkcywgMC40NSksXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHYW1lU2V0dGluZ3MsIFRpbGVFdmVudERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBtZW1vcnlTdG9yZSA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5jb25zdCBTVE9SQUdFX0tFWVMgPSB7XG4gIENVU1RPTV9FVkVOVFM6ICdzdWdvcm9rdV9jdXN0b21fZXZlbnRzX3YxJyxcbiAgU0VUVElOR1M6ICdzdWdvcm9rdV9zZXR0aW5nc192MScsXG59O1xuXG5hc3luYyBmdW5jdGlvbiBzdG9yYWdlR2V0PFQ+KGtleTogc3RyaW5nLCBmYWxsYmFjazogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBwZiA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAocGYpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsID0gYXdhaXQgcGYuZ2V0PFQ+KGtleSwgZmFsbGJhY2spO1xuICAgICAgcmV0dXJuIHZhbCA/PyBmYWxsYmFjaztcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBmYWxsYmFjaztcbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3KSByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgZmFsbGJhY2tcbiAgfVxuICByZXR1cm4gKG1lbW9yeVN0b3JlLmhhcyhrZXkpID8gKG1lbW9yeVN0b3JlLmdldChrZXkpIGFzIFQpIDogZmFsbGJhY2spO1xufVxuXG5hc3luYyBmdW5jdGlvbiBzdG9yYWdlU2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8dm9pZD4ge1xuICBtZW1vcnlTdG9yZS5zZXQoa2V5LCB2YWx1ZSk7XG4gIGNvbnN0IHBmID0gd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2U7XG4gIGlmIChwZikge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgICAgaWYgKHNlcmlhbGl6ZWQubGVuZ3RoIDw9IDYwMDAwKSB7XG4gICAgICAgIGF3YWl0IHBmLnNldChrZXksIHZhbHVlKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICB3aW5kb3cubG9jYWxTdG9yYWdlLnNldEl0ZW0oa2V5LCBKU09OLnN0cmluZ2lmeSh2YWx1ZSkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgc3RvcmFnZSBlcnJvcnNcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEN1c3RvbUV2ZW50cygpOiBQcm9taXNlPFRpbGVFdmVudERlZltdPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IHN0b3JhZ2VHZXQ8VGlsZUV2ZW50RGVmW10+KFNUT1JBR0VfS0VZUy5DVVNUT01fRVZFTlRTLCBbXSk7XG4gIGlmICghQXJyYXkuaXNBcnJheShyYXcpKSByZXR1cm4gW107XG4gIHJldHVybiByYXcuZmlsdGVyKChpdGVtKSA9PiBpdGVtICYmIHR5cGVvZiBpdGVtLmlkID09PSAnc3RyaW5nJyAmJiB0eXBlb2YgaXRlbS5uYW1lID09PSAnc3RyaW5nJyk7XG59XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlQ3VzdG9tRXZlbnRzKGV2ZW50czogVGlsZUV2ZW50RGVmW10pOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY3VzdG9tT25seSA9IGV2ZW50cy5maWx0ZXIoKGUpID0+ICFlLmlzQnVpbHRpbik7XG4gIGF3YWl0IHN0b3JhZ2VTZXQoU1RPUkFHRV9LRVlTLkNVU1RPTV9FVkVOVFMsIGN1c3RvbU9ubHkpO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFNhdmVkU2V0dGluZ3MoKTogUHJvbWlzZTxQYXJ0aWFsPEdhbWVTZXR0aW5ncz4gfCBudWxsPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IHN0b3JhZ2VHZXQ8UGFydGlhbDxHYW1lU2V0dGluZ3M+IHwgbnVsbD4oU1RPUkFHRV9LRVlTLlNFVFRJTkdTLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBudWxsO1xuICByZXR1cm4gcmF3O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVNldHRpbmdzU25hcHNob3Qoc2V0dGluZ3M6IEdhbWVTZXR0aW5ncyk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBTdHJpcCBidWxreSB1cGxvYWRlZCBpbWFnZSBkYXRhIFVSTHMgaWYgdG90YWwgSlNPTiB3b3VsZCBhcHByb2FjaCB0aGUgNjRLQiBxdW90YVxuICBsZXQgY2FuZGlkYXRlOiBHYW1lU2V0dGluZ3MgPSBzZXR0aW5ncztcbiAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KGNhbmRpZGF0ZSk7XG4gIGlmIChzZXJpYWxpemVkLmxlbmd0aCA+IDUyMDAwKSB7XG4gICAgY2FuZGlkYXRlID0ge1xuICAgICAgLi4uc2V0dGluZ3MsXG4gICAgICBwbGF5ZXJzOiBzZXR0aW5ncy5wbGF5ZXJzLm1hcCgocCkgPT4gKHsgLi4ucCwgYXZhdGFyRGF0YVVybDogbnVsbCB9KSksXG4gICAgfTtcbiAgfVxuICBhd2FpdCBzdG9yYWdlU2V0KFNUT1JBR0VfS0VZUy5TRVRUSU5HUywgY2FuZGlkYXRlKTtcbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmJpdENvbnRyb2xzIH0gZnJvbSAndGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgYnVpbGRCb2FyZExheW91dCwgdHlwZSBCb2FyZEJvdW5kcyB9IGZyb20gJy4vYm9hcmRMYXlvdXQnO1xuaW1wb3J0IHsgUFJFU0VUX0FWQVRBUlMgfSBmcm9tICcuL2NvbnN0YW50cyc7XG5pbXBvcnQgdHlwZSB7IEJvYXJkVGlsZURhdGEsIFBsYXllclJ1bnRpbWUsIFRpbGVFdmVudERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgVG9rZW5WaXN1YWwge1xuICBncm91cDogVEhSRUUuR3JvdXA7XG4gIGJvZHlNZXNoOiBUSFJFRS5PYmplY3QzRCB8IG51bGw7XG4gIGJhZGdlU3ByaXRlOiBUSFJFRS5TcHJpdGU7XG4gIHJpbmdNZXNoOiBUSFJFRS5NZXNoO1xuICBhdmF0YXJLZXk6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIENvbmZldHRpUGllY2Uge1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB2ejogbnVtYmVyO1xuICByeDogbnVtYmVyO1xuICByeTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTdWdvcm9rdVNjZW5lM0Qge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHByaXZhdGUgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwcml2YXRlIGNhbWVyYTogVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7XG4gIHByaXZhdGUgY29udHJvbHM6IE9yYml0Q29udHJvbHM7XG4gIHByaXZhdGUgZGlyTGlnaHQ6IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQ7XG5cbiAgcHJpdmF0ZSBib2FyZEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgdG9rZW5zR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSBwcm9wc0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHByaXZhdGUgb3ZlcmZsb3dHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICBwcml2YXRlIGNvbmZldHRpR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcblxuICBwcml2YXRlIHRpbGVNZXNoZXM6IFRIUkVFLk1lc2hbXSA9IFtdO1xuICBwcml2YXRlIHRpbGVzOiBCb2FyZFRpbGVEYXRhW10gPSBbXTtcbiAgcHJpdmF0ZSBib3VuZHM6IEJvYXJkQm91bmRzID0ge1xuICAgIG1pblg6IC0xMCxcbiAgICBtYXhYOiAxMCxcbiAgICBtaW5aOiAtMTAsXG4gICAgbWF4WjogMTAsXG4gICAgd2lkdGg6IDIwLFxuICAgIGRlcHRoOiAyMCxcbiAgICBjZW50ZXJYOiAwLFxuICAgIGNlbnRlclo6IDAsXG4gIH07XG5cbiAgcHJpdmF0ZSBnbHRmTG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgcHJpdmF0ZSB0ZXhMb2FkZXIgPSBuZXcgVEhSRUUuVGV4dHVyZUxvYWRlcigpO1xuXG4gIHByaXZhdGUgd29vZFRleDogVEhSRUUuVGV4dHVyZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdvb2ROb3JtYWw6IFRIUkVFLlRleHR1cmUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB3b29kUm91Z2g6IFRIUkVFLlRleHR1cmUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmZWx0VGV4OiBUSFJFRS5UZXh0dXJlIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBwYXduVGVtcGxhdGU6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ29hbEFyY2hUZW1wbGF0ZTogVEhSRUUuT2JqZWN0M0QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwaW5lVGVtcGxhdGU6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSB0b2tlblZpc3VhbHM6IFRva2VuVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBvdmVyZmxvd1Nwcml0ZXMgPSBuZXcgTWFwPG51bWJlciwgVEhSRUUuU3ByaXRlPigpO1xuICBwcml2YXRlIGF2YXRhclRleENhY2hlID0gbmV3IE1hcDxzdHJpbmcsIFRIUkVFLlRleHR1cmU+KCk7XG4gIHByaXZhdGUgdGlsZVRleENhY2hlID0gbmV3IE1hcDxzdHJpbmcsIFRIUkVFLkNhbnZhc1RleHR1cmU+KCk7XG5cbiAgcHJpdmF0ZSBkaWNlTWVzaDogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBkaWNlU2hhZG93OiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIGNvbmZldHRpOiBDb25mZXR0aVBpZWNlW10gPSBbXTtcblxuICBwcml2YXRlIGNhbWVyYU1vZGU6ICdmb2xsb3cnIHwgJ292ZXJ2aWV3JyA9ICdmb2xsb3cnO1xuICBwcml2YXRlIGZvY3VzUG9pbnQgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAwLjMsIDApO1xuICBwcml2YXRlIGRlc2lyZWRDYW1PZmZzZXQgPSBuZXcgVEhSRUUuVmVjdG9yMygwLCAxMC41LCAxMS41KTtcbiAgcHJpdmF0ZSB1c2VyT3JiaXRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdXRvT3JiaXRBbmdsZSA9IDA7XG5cbiAgcHJpdmF0ZSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3MgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBvblRpbGVDbGlja0NiOiAoKHRpbGVJbmRleDogbnVtYmVyKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBjb250ZXh0TG9zdEhhbmRsZXI6IChlOiBFdmVudCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHsgY2FudmFzLCBhbnRpYWxpYXM6IHRydWUsIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnIH0pO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHdpbmRvdy5pbm5lcldpZHRoLCB3aW5kb3cuaW5uZXJIZWlnaHQsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDg7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoJyNmNGU2Y2YnKTtcbiAgICB0aGlzLnNjZW5lLmZvZyA9IG5ldyBUSFJFRS5Gb2coJyNmNGU2Y2YnLCA0OCwgMTM1KTtcblxuICAgIHRoaXMuY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDQ2LCB3aW5kb3cuaW5uZXJXaWR0aCAvIE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCksIDAuMiwgMjIwKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMCwgMTIsIDE0KTtcblxuICAgIHRoaXMuY29udHJvbHMgPSBuZXcgT3JiaXRDb250cm9scyh0aGlzLmNhbWVyYSwgdGhpcy5jYW52YXMpO1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlRGFtcGluZyA9IHRydWU7XG4gICAgdGhpcy5jb250cm9scy5kYW1waW5nRmFjdG9yID0gMC4wODtcbiAgICB0aGlzLmNvbnRyb2xzLm1heFBvbGFyQW5nbGUgPSBNYXRoLlBJICogMC40NDtcbiAgICB0aGlzLmNvbnRyb2xzLm1pblBvbGFyQW5nbGUgPSAwLjIyO1xuICAgIHRoaXMuY29udHJvbHMubWluRGlzdGFuY2UgPSA1LjU7XG4gICAgdGhpcy5jb250cm9scy5tYXhEaXN0YW5jZSA9IDY4O1xuICAgIHRoaXMuY29udHJvbHMuYWRkRXZlbnRMaXN0ZW5lcignc3RhcnQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnVzZXJPcmJpdGluZyA9IHRydWU7XG4gICAgfSk7XG4gICAgdGhpcy5jb250cm9scy5hZGRFdmVudExpc3RlbmVyKCdlbmQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnVzZXJPcmJpdGluZyA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gV2FybSB0YWJsZXRvcCBsaWdodGluZ1xuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4ZmZmOWVlLCAweGM5OWM2YiwgMS40NSk7XG4gICAgdGhpcy5zY2VuZS5hZGQoaGVtaSk7XG5cbiAgICB0aGlzLmRpckxpZ2h0ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoMHhmZmY1ZTAsIDIuMjUpO1xuICAgIHRoaXMuZGlyTGlnaHQucG9zaXRpb24uc2V0KDE2LCAyOCwgMTQpO1xuICAgIHRoaXMuZGlyTGlnaHQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cubWFwU2l6ZS5zZXQoMjA0OCwgMjA0OCk7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLm5lYXIgPSAyO1xuICAgIHRoaXMuZGlyTGlnaHQuc2hhZG93LmNhbWVyYS5mYXIgPSA4MDtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC0yNjtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEucmlnaHQgPSAyNjtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5jYW1lcmEudG9wID0gMjY7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0yNjtcbiAgICB0aGlzLmRpckxpZ2h0LnNoYWRvdy5iaWFzID0gLTAuMDAwNjtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmRpckxpZ2h0KTtcblxuICAgIGNvbnN0IHJpbUxpZ2h0ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoMHhkOWYyZmYsIDAuNTUpO1xuICAgIHJpbUxpZ2h0LnBvc2l0aW9uLnNldCgtMTQsIDEyLCAtMTYpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbUxpZ2h0KTtcblxuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuYm9hcmRHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5wcm9wc0dyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnRva2Vuc0dyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLm92ZXJmbG93R3JvdXApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuY29uZmV0dGlHcm91cCk7XG5cbiAgICAvLyAzRCBEaWVcbiAgICBjb25zdCB7IG1lc2gsIHNoYWRvdyB9ID0gdGhpcy5jcmVhdGVEaWNlTWVzaCgpO1xuICAgIHRoaXMuZGljZU1lc2ggPSBtZXNoO1xuICAgIHRoaXMuZGljZVNoYWRvdyA9IHNoYWRvdztcbiAgICB0aGlzLmRpY2VNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLmRpY2VTaGFkb3cudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuZGljZU1lc2gpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMuZGljZVNoYWRvdyk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5jb250ZXh0TG9zdEhhbmRsZXIgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9O1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCB0aGlzLmNvbnRleHRMb3N0SGFuZGxlcik7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJEb3duUG9zID0geyB4OiBlLmNsaWVudFgsIHk6IGUuY2xpZW50WSB9O1xuICAgIH0pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMub25UaWxlQ2xpY2tDYikgcmV0dXJuO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5wb2ludGVyRG93blBvcy54LCBlLmNsaWVudFkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnkpO1xuICAgICAgaWYgKGRpc3QgPiA4KSByZXR1cm47XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBuZGMgPSBuZXcgVEhSRUUuVmVjdG9yMihcbiAgICAgICAgKChlLmNsaWVudFggLSByZWN0LmxlZnQpIC8gcmVjdC53aWR0aCkgKiAyIC0gMSxcbiAgICAgICAgLSgoZS5jbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDFcbiAgICAgICk7XG4gICAgICB0aGlzLnJheWNhc3Rlci5zZXRGcm9tQ2FtZXJhKG5kYywgdGhpcy5jYW1lcmEpO1xuICAgICAgY29uc3QgaGl0cyA9IHRoaXMucmF5Y2FzdGVyLmludGVyc2VjdE9iamVjdHModGhpcy50aWxlTWVzaGVzLCBmYWxzZSk7XG4gICAgICBpZiAoaGl0cy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IGhpdHNbMF0ub2JqZWN0LnVzZXJEYXRhLnRpbGVJbmRleCBhcyBudW1iZXIgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0eXBlb2YgaWR4ID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHRoaXMub25UaWxlQ2xpY2tDYihpZHgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBsb2FkQXNzZXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRUZXggPSAodXJsOiBzdHJpbmcsIGlzQ29sb3I6IGJvb2xlYW4pOiBQcm9taXNlPFRIUkVFLlRleHR1cmUgfCBudWxsPiA9PlxuICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICAgICAgdGhpcy50ZXhMb2FkZXIubG9hZChcbiAgICAgICAgICB1cmwsXG4gICAgICAgICAgKHRleCkgPT4ge1xuICAgICAgICAgICAgdGV4LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgICB0ZXgud3JhcFQgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICAgICAgICAgIGlmIChpc0NvbG9yKSB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgICAgICAgcmVzb2x2ZSh0ZXgpO1xuICAgICAgICAgIH0sXG4gICAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICAgICgpID0+IHJlc29sdmUobnVsbClcbiAgICAgICAgKTtcbiAgICAgIH0pO1xuXG4gICAgY29uc3QgbG9hZEdsYiA9IGFzeW5jICh1cmw6IHN0cmluZywgdGFyZ2V0SGVpZ2h0OiBudW1iZXIpOiBQcm9taXNlPFRIUkVFLk9iamVjdDNEIHwgbnVsbD4gPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgZ2x0ZiA9IGF3YWl0IHRoaXMuZ2x0ZkxvYWRlci5sb2FkQXN5bmModXJsKTtcbiAgICAgICAgY29uc3Qgcm9vdCA9IGdsdGYuc2NlbmU7XG4gICAgICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChyb290KTtcbiAgICAgICAgY29uc3Qgc2l6ZSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgICAgIGJveC5nZXRTaXplKHNpemUpO1xuICAgICAgICBjb25zdCBzY2FsZSA9IHNpemUueSA+IDAuMDAxID8gdGFyZ2V0SGVpZ2h0IC8gc2l6ZS55IDogMTtcbiAgICAgICAgcm9vdC5zY2FsZS5zZXRTY2FsYXIoc2NhbGUpO1xuICAgICAgICByb290LnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuICAgICAgICBjb25zdCBib3gyID0gbmV3IFRIUkVFLkJveDMoKS5zZXRGcm9tT2JqZWN0KHJvb3QpO1xuICAgICAgICBjb25zdCBjZW50ZXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICAgICAgICBib3gyLmdldENlbnRlcihjZW50ZXIpO1xuICAgICAgICByb290LnBvc2l0aW9uLnNldCgtY2VudGVyLngsIC1ib3gyLm1pbi55LCAtY2VudGVyLnopO1xuICAgICAgICBjb25zdCB3cmFwcGVyID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICAgIHdyYXBwZXIuYWRkKHJvb3QpO1xuICAgICAgICB3cmFwcGVyLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgICBpZiAoKG9iaiBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICAgIG9iai5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgIG9iai5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm4gd3JhcHBlcjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3QgW3dvb2QsIHdvb2ROLCB3b29kUiwgZmVsdCwgcGF3biwgZ29hbEFyY2gsIHBpbmVdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3RhYmxlX3dvb2QucG5nJywgdHJ1ZSksXG4gICAgICBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvdGFibGVfd29vZF9ub3JtYWwucG5nJywgZmFsc2UpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3RhYmxlX3dvb2Rfcm91Z2huZXNzLnBuZycsIGZhbHNlKSxcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9mZWx0X21hdC5wbmcnLCB0cnVlKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvcGF3bi5nbGInLCAxLjE1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvZ29hbF9hcmNoLmdsYicsIDIuNCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3BpbmVfcHJvcC5nbGInLCAxLjkpLFxuICAgIF0pO1xuXG4gICAgdGhpcy53b29kVGV4ID0gd29vZDtcbiAgICB0aGlzLndvb2ROb3JtYWwgPSB3b29kTjtcbiAgICB0aGlzLndvb2RSb3VnaCA9IHdvb2RSO1xuICAgIHRoaXMuZmVsdFRleCA9IGZlbHQ7XG4gICAgdGhpcy5wYXduVGVtcGxhdGUgPSBwYXduO1xuICAgIHRoaXMuZ29hbEFyY2hUZW1wbGF0ZSA9IGdvYWxBcmNoO1xuICAgIHRoaXMucGluZVRlbXBsYXRlID0gcGluZTtcbiAgfVxuXG4gIHNldE9uVGlsZUNsaWNrKGNiOiAoKHRpbGVJbmRleDogbnVtYmVyKSA9PiB2b2lkKSB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLm9uVGlsZUNsaWNrQ2IgPSBjYjtcbiAgfVxuXG4gIHNldENhbWVyYU1vZGUobW9kZTogJ2ZvbGxvdycgfCAnb3ZlcnZpZXcnKTogdm9pZCB7XG4gICAgdGhpcy5jYW1lcmFNb2RlID0gbW9kZTtcbiAgICBpZiAobW9kZSA9PT0gJ292ZXJ2aWV3Jykge1xuICAgICAgY29uc3Qgc3BhbiA9IE1hdGgubWF4KHRoaXMuYm91bmRzLndpZHRoLCB0aGlzLmJvdW5kcy5kZXB0aCk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5tYXgoMTUsIHNwYW4gKiAwLjk2KTtcbiAgICAgIHRoaXMuZm9jdXNQb2ludC5zZXQoMCwgMC4yLCAwKTtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldCgwLCBkaXN0ICogMC44NSwgZGlzdCAqIDAuNzIpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQuY29weSh0aGlzLmZvY3VzUG9pbnQpO1xuICAgICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgICB9XG4gIH1cblxuICBnZXRDYW1lcmFNb2RlKCk6ICdmb2xsb3cnIHwgJ292ZXJ2aWV3JyB7XG4gICAgcmV0dXJuIHRoaXMuY2FtZXJhTW9kZTtcbiAgfVxuXG4gIGhhbmRsZVJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gIH1cblxuICByZWJ1aWxkQm9hcmQoXG4gICAgdGlsZUNvdW50OiBudW1iZXIsXG4gICAgdGlsZUFzc2lnbm1lbnRzOiBSZWNvcmQ8bnVtYmVyLCBzdHJpbmc+LFxuICAgIGV2ZW50c0J5SWQ6IE1hcDxzdHJpbmcsIFRpbGVFdmVudERlZj5cbiAgKTogQm9hcmRUaWxlRGF0YVtdIHtcbiAgICBjb25zdCB7IHRpbGVzLCBib3VuZHMgfSA9IGJ1aWxkQm9hcmRMYXlvdXQodGlsZUNvdW50LCB0aWxlQXNzaWdubWVudHMpO1xuICAgIHRoaXMudGlsZXMgPSB0aWxlcztcbiAgICB0aGlzLmJvdW5kcyA9IGJvdW5kcztcbiAgICB0aGlzLnRpbGVNZXNoZXMgPSBbXTtcblxuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLmJvYXJkR3JvdXApO1xuICAgIHRoaXMuY2xlYXJHcm91cCh0aGlzLnByb3BzR3JvdXApO1xuXG4gICAgLy8gQWRqdXN0IGRpcmVjdGlvbmFsIHNoYWRvdyBmcnVzdHVtIHRvIGNvdmVyIGJvYXJkXG4gICAgY29uc3QgaGFsZlNwYW4gPSBNYXRoLm1heCgxOCwgTWF0aC5tYXgoYm91bmRzLndpZHRoLCBib3VuZHMuZGVwdGgpICogMC42OCk7XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtaGFsZlNwYW47XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLnJpZ2h0ID0gaGFsZlNwYW47XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLnRvcCA9IGhhbGZTcGFuO1xuICAgIHRoaXMuZGlyTGlnaHQuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtaGFsZlNwYW47XG4gICAgdGhpcy5kaXJMaWdodC5zaGFkb3cuY2FtZXJhLnVwZGF0ZVByb2plY3Rpb25NYXRyaXgoKTtcblxuICAgIC8vIDEuIFdvb2RlbiBUYWJsZXRvcFxuICAgIGNvbnN0IHRhYmxlVyA9IGJvdW5kcy53aWR0aCArIDI2O1xuICAgIGNvbnN0IHRhYmxlRCA9IGJvdW5kcy5kZXB0aCArIDI2O1xuICAgIGNvbnN0IHdvb2RNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZGNiNDg2LFxuICAgICAgcm91Z2huZXNzOiAwLjcyLFxuICAgICAgbWV0YWxuZXNzOiAwLjA0LFxuICAgIH0pO1xuICAgIGlmICh0aGlzLndvb2RUZXgpIHtcbiAgICAgIGNvbnN0IHd0ID0gdGhpcy53b29kVGV4LmNsb25lKCk7XG4gICAgICB3dC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICB3dC5yZXBlYXQuc2V0KE1hdGgubWF4KDIsIE1hdGgucm91bmQodGFibGVXIC8gOCkpLCBNYXRoLm1heCgyLCBNYXRoLnJvdW5kKHRhYmxlRCAvIDgpKSk7XG4gICAgICB3b29kTWF0Lm1hcCA9IHd0O1xuICAgIH1cbiAgICBpZiAodGhpcy53b29kTm9ybWFsKSB7XG4gICAgICBjb25zdCB3biA9IHRoaXMud29vZE5vcm1hbC5jbG9uZSgpO1xuICAgICAgd24ubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgd24ucmVwZWF0LnNldChNYXRoLm1heCgyLCBNYXRoLnJvdW5kKHRhYmxlVyAvIDgpKSwgTWF0aC5tYXgoMiwgTWF0aC5yb3VuZCh0YWJsZUQgLyA4KSkpO1xuICAgICAgd29vZE1hdC5ub3JtYWxNYXAgPSB3bjtcbiAgICB9XG4gICAgaWYgKHRoaXMud29vZFJvdWdoKSB7XG4gICAgICBjb25zdCB3ciA9IHRoaXMud29vZFJvdWdoLmNsb25lKCk7XG4gICAgICB3ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICB3ci5yZXBlYXQuc2V0KE1hdGgubWF4KDIsIE1hdGgucm91bmQodGFibGVXIC8gOCkpLCBNYXRoLm1heCgyLCBNYXRoLnJvdW5kKHRhYmxlRCAvIDgpKSk7XG4gICAgICB3b29kTWF0LnJvdWdobmVzc01hcCA9IHdyO1xuICAgIH1cbiAgICBjb25zdCB0YWJsZU1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkodGFibGVXLCAwLjgsIHRhYmxlRCksIHdvb2RNYXQpO1xuICAgIHRhYmxlTWVzaC5wb3NpdGlvbi5zZXQoMCwgLTAuNDUsIDApO1xuICAgIHRhYmxlTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmJvYXJkR3JvdXAuYWRkKHRhYmxlTWVzaCk7XG5cbiAgICAvLyAyLiBXb29kZW4gQm9yZGVyIEZyYW1lICsgQ296eSBGZWx0IE1hdFxuICAgIGNvbnN0IGZyYW1lTWVzaCA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkJveEdlb21ldHJ5KGJvdW5kcy53aWR0aCArIDEuNCwgMC4xNiwgYm91bmRzLmRlcHRoICsgMS40KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDdhNGEyYiwgcm91Z2huZXNzOiAwLjU1IH0pXG4gICAgKTtcbiAgICBmcmFtZU1lc2gucG9zaXRpb24uc2V0KDAsIC0wLjAyLCAwKTtcbiAgICBmcmFtZU1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5ib2FyZEdyb3VwLmFkZChmcmFtZU1lc2gpO1xuXG4gICAgY29uc3QgbWF0TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGY0ZWFkNSxcbiAgICAgIHJvdWdobmVzczogMC45LFxuICAgICAgbWV0YWxuZXNzOiAwLjAsXG4gICAgfSk7XG4gICAgaWYgKHRoaXMuZmVsdFRleCkge1xuICAgICAgY29uc3QgZnQgPSB0aGlzLmZlbHRUZXguY2xvbmUoKTtcbiAgICAgIGZ0Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIGZ0LnJlcGVhdC5zZXQoTWF0aC5tYXgoMiwgTWF0aC5yb3VuZChib3VuZHMud2lkdGggLyA2KSksIE1hdGgubWF4KDIsIE1hdGgucm91bmQoYm91bmRzLmRlcHRoIC8gNikpKTtcbiAgICAgIG1hdE1hdC5tYXAgPSBmdDtcbiAgICB9XG4gICAgY29uc3QgZmVsdE1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoYm91bmRzLndpZHRoLCAwLjEyLCBib3VuZHMuZGVwdGgpLCBtYXRNYXQpO1xuICAgIGZlbHRNZXNoLnBvc2l0aW9uLnNldCgwLCAwLjAyLCAwKTtcbiAgICBmZWx0TWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLmJvYXJkR3JvdXAuYWRkKGZlbHRNZXNoKTtcblxuICAgIC8vIDMuIENvbm5lY3RvcnMgYmV0d2VlbiBjb25zZWN1dGl2ZSB0aWxlc1xuICAgIGNvbnN0IGxpbmtHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC40MiwgMC4wOSwgMS4wKTtcbiAgICBjb25zdCBsaW5rTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4YzU5YjZkLCByb3VnaG5lc3M6IDAuNjUgfSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aWxlcy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0aWxlc1tpXTtcbiAgICAgIGNvbnN0IGIgPSB0aWxlc1tpICsgMV07XG4gICAgICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgICAgIGNvbnN0IGR6ID0gYi56IC0gYS56O1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHopO1xuICAgICAgY29uc3QgYnJpZGdlID0gbmV3IFRIUkVFLk1lc2gobGlua0dlbywgbGlua01hdCk7XG4gICAgICBicmlkZ2Uuc2NhbGUueiA9IE1hdGgubWF4KDAuNCwgbGVuIC0gMS4zNSk7XG4gICAgICBicmlkZ2UucG9zaXRpb24uc2V0KChhLnggKyBiLngpICogMC41LCAwLjA5LCAoYS56ICsgYi56KSAqIDAuNSk7XG4gICAgICBicmlkZ2Uucm90YXRpb24ueSA9IE1hdGguYXRhbjIoZHgsIGR6KTtcbiAgICAgIGJyaWRnZS5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuYm9hcmRHcm91cC5hZGQoYnJpZGdlKTtcbiAgICB9XG5cbiAgICAvLyA0LiBUaWxlcyAoU3RhcnQsIDEuLk4tMSwgR29hbClcbiAgICBjb25zdCB0aWxlQmFzZUdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjg4LCAwLjIyLCAxLjg4KTtcbiAgICBjb25zdCB0aWxlVG9wR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMS42NiwgMS42Nik7XG4gICAgY29uc3QgYmFzZU1hdENhY2hlID0gbmV3IE1hcDxzdHJpbmcsIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsPigpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aWxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgdCA9IHRpbGVzW2ldO1xuICAgICAgY29uc3QgaXNTdGFydCA9IGkgPT09IDA7XG4gICAgICBjb25zdCBpc0dvYWwgPSBpID09PSB0aWxlQ291bnQ7XG4gICAgICBjb25zdCBldiA9IGV2ZW50c0J5SWQuZ2V0KHQuZXZlbnRJZCkgfHwgZXZlbnRzQnlJZC5nZXQoJ25vcm1hbCcpITtcbiAgICAgIGNvbnN0IHJpbUNvbG9yID0gaXNTdGFydCA/ICcjMkJCNTlCJyA6IGlzR29hbCA/ICcjRjRCNDFBJyA6IGV2LmNvbG9yO1xuXG4gICAgICBsZXQgYmFzZU1hdCA9IGJhc2VNYXRDYWNoZS5nZXQocmltQ29sb3IpO1xuICAgICAgaWYgKCFiYXNlTWF0KSB7XG4gICAgICAgIGJhc2VNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiBuZXcgVEhSRUUuQ29sb3IocmltQ29sb3IpLmxlcnAobmV3IFRIUkVFLkNvbG9yKCcjZmZmZmZmJyksIDAuMiksXG4gICAgICAgICAgcm91Z2huZXNzOiAwLjQ1LFxuICAgICAgICAgIG1ldGFsbmVzczogaXNHb2FsID8gMC4yNSA6IDAuMDUsXG4gICAgICAgIH0pO1xuICAgICAgICBiYXNlTWF0Q2FjaGUuc2V0KHJpbUNvbG9yLCBiYXNlTWF0KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGJhc2VNZXNoID0gbmV3IFRIUkVFLk1lc2godGlsZUJhc2VHZW8sIGJhc2VNYXQpO1xuICAgICAgYmFzZU1lc2gucG9zaXRpb24uc2V0KHQueCwgdC55LCB0LnopO1xuICAgICAgYmFzZU1lc2guY2FzdFNoYWRvdyA9IGZhbHNlO1xuICAgICAgYmFzZU1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBiYXNlTWVzaC51c2VyRGF0YS50aWxlSW5kZXggPSBpO1xuICAgICAgdGhpcy5ib2FyZEdyb3VwLmFkZChiYXNlTWVzaCk7XG4gICAgICB0aGlzLnRpbGVNZXNoZXMucHVzaChiYXNlTWVzaCk7XG5cbiAgICAgIGNvbnN0IHRvcFRleCA9IHRoaXMuZ2V0VGlsZUxhYmVsVGV4dHVyZShpLCB0aWxlQ291bnQsIGV2LCBpc1N0YXJ0LCBpc0dvYWwpO1xuICAgICAgY29uc3QgdG9wTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgbWFwOiB0b3BUZXgsXG4gICAgICAgIHJvdWdobmVzczogMC41NSxcbiAgICAgICAgbWV0YWxuZXNzOiAwLjAyLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB0b3BNZXNoID0gbmV3IFRIUkVFLk1lc2godGlsZVRvcEdlbywgdG9wTWF0KTtcbiAgICAgIHRvcE1lc2gucm90YXRpb24ueCA9IC1NYXRoLlBJICogMC41O1xuICAgICAgdG9wTWVzaC5wb3NpdGlvbi5zZXQodC54LCB0LnkgKyAwLjExNSwgdC56KTtcbiAgICAgIHRvcE1lc2gucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0b3BNZXNoLnVzZXJEYXRhLnRpbGVJbmRleCA9IGk7XG4gICAgICB0aGlzLmJvYXJkR3JvdXAuYWRkKHRvcE1lc2gpO1xuICAgICAgdGhpcy50aWxlTWVzaGVzLnB1c2godG9wTWVzaCk7XG4gICAgfVxuXG4gICAgLy8gNS4gR29hbCBBcmNod2F5IG9uIEdvYWwgVGlsZVxuICAgIGNvbnN0IGdvYWxUaWxlID0gdGlsZXNbdGlsZXMubGVuZ3RoIC0gMV07XG4gICAgY29uc3QgcHJldlRpbGUgPSB0aWxlc1tNYXRoLm1heCgwLCB0aWxlcy5sZW5ndGggLSAyKV07XG4gICAgaWYgKHRoaXMuZ29hbEFyY2hUZW1wbGF0ZSkge1xuICAgICAgY29uc3QgYXJjaCA9IHRoaXMuZ29hbEFyY2hUZW1wbGF0ZS5jbG9uZSgpO1xuICAgICAgYXJjaC5wb3NpdGlvbi5zZXQoZ29hbFRpbGUueCwgZ29hbFRpbGUueSArIDAuMTEsIGdvYWxUaWxlLnopO1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLmF0YW4yKGdvYWxUaWxlLnggLSBwcmV2VGlsZS54LCBnb2FsVGlsZS56IC0gcHJldlRpbGUueik7XG4gICAgICBhcmNoLnJvdGF0aW9uLnkgPSBhbmdsZSArIE1hdGguUEkgKiAwLjU7XG4gICAgICB0aGlzLnByb3BzR3JvdXAuYWRkKGFyY2gpO1xuICAgIH1cblxuICAgIC8vIDYuIERlY29yYXRpdmUgbWluaWF0dXJlIHBpbmUgdHJlZXMgb3V0c2lkZSB0aGUgZmVsdCBtYXQgcmltXG4gICAgaWYgKHRoaXMucGluZVRlbXBsYXRlKSB7XG4gICAgICBjb25zdCBwZXJpbWV0ZXJTcG90czogQXJyYXk8W251bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgICAgWy1ib3VuZHMud2lkdGggKiAwLjUgLSAyLjEsIC1ib3VuZHMuZGVwdGggKiAwLjUgLSAxLjYsIDEuMF0sXG4gICAgICAgIFtib3VuZHMud2lkdGggKiAwLjUgKyAyLjEsIC1ib3VuZHMuZGVwdGggKiAwLjUgLSAxLjYsIDEuMTVdLFxuICAgICAgICBbLWJvdW5kcy53aWR0aCAqIDAuNSAtIDIuMiwgYm91bmRzLmRlcHRoICogMC41ICsgMS44LCAwLjk1XSxcbiAgICAgICAgW2JvdW5kcy53aWR0aCAqIDAuNSArIDIuMiwgYm91bmRzLmRlcHRoICogMC41ICsgMS44LCAxLjFdLFxuICAgICAgICBbLWJvdW5kcy53aWR0aCAqIDAuNSAtIDIuMywgMCwgMC45XSxcbiAgICAgICAgW2JvdW5kcy53aWR0aCAqIDAuNSArIDIuMywgMCwgMS4wNV0sXG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCBbcHgsIHB6LCBzY10gb2YgcGVyaW1ldGVyU3BvdHMpIHtcbiAgICAgICAgY29uc3QgdHJlZSA9IHRoaXMucGluZVRlbXBsYXRlLmNsb25lKCk7XG4gICAgICAgIHRyZWUucG9zaXRpb24uc2V0KHB4LCAtMC4wNSwgcHopO1xuICAgICAgICB0cmVlLnNjYWxlLnNldFNjYWxhcihzYyk7XG4gICAgICAgIHRoaXMucHJvcHNHcm91cC5hZGQodHJlZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuY2FtZXJhTW9kZSA9PT0gJ292ZXJ2aWV3Jykge1xuICAgICAgdGhpcy5zZXRDYW1lcmFNb2RlKCdvdmVydmlldycpO1xuICAgIH1cblxuICAgIHJldHVybiB0aWxlcztcbiAgfVxuXG4gIHN5bmNUb2tlbnMoXG4gICAgcGxheWVyczogUGxheWVyUnVudGltZVtdLFxuICAgIGFjdGl2ZVBsYXllckluZGV4OiBudW1iZXIsXG4gICAgaG9wT3ZlcnJpZGU/OiB7IHBsYXllckluZGV4OiBudW1iZXI7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICAvLyBFbnN1cmUgd2UgaGF2ZSBleGFjdCBudW1iZXIgb2YgdG9rZW4gdmlzdWFsc1xuICAgIHdoaWxlICh0aGlzLnRva2VuVmlzdWFscy5sZW5ndGggPCBwbGF5ZXJzLmxlbmd0aCkge1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy50b2tlblZpc3VhbHMubGVuZ3RoO1xuICAgICAgdGhpcy50b2tlblZpc3VhbHMucHVzaCh0aGlzLmNyZWF0ZVRva2VuVmlzdWFsKHBsYXllcnNbaWR4XSkpO1xuICAgIH1cbiAgICB3aGlsZSAodGhpcy50b2tlblZpc3VhbHMubGVuZ3RoID4gcGxheWVycy5sZW5ndGgpIHtcbiAgICAgIGNvbnN0IHJlbW92ZWQgPSB0aGlzLnRva2VuVmlzdWFscy5wb3AoKSE7XG4gICAgICB0aGlzLnRva2Vuc0dyb3VwLnJlbW92ZShyZW1vdmVkLmdyb3VwKTtcbiAgICB9XG5cbiAgICAvLyBHcm91cCBwbGF5ZXJzIHBlciB0aWxlIGZvciBuZWF0IGNsdXN0ZXJpbmdcbiAgICBjb25zdCB0aWxlQnVja2V0cyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXJbXT4oKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgcGxheWVycykge1xuICAgICAgaWYgKGhvcE92ZXJyaWRlICYmIHAuaW5kZXggPT09IGhvcE92ZXJyaWRlLnBsYXllckluZGV4KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGxpc3QgPSB0aWxlQnVja2V0cy5nZXQocC5wb3NpdGlvbikgfHwgW107XG4gICAgICBsaXN0LnB1c2gocC5pbmRleCk7XG4gICAgICB0aWxlQnVja2V0cy5zZXQocC5wb3NpdGlvbiwgbGlzdCk7XG4gICAgfVxuXG4gICAgLy8gQ2xlYXIgb2xkIG92ZXJmbG93IHNwcml0ZXNcbiAgICB0aGlzLmNsZWFyR3JvdXAodGhpcy5vdmVyZmxvd0dyb3VwKTtcbiAgICB0aGlzLm92ZXJmbG93U3ByaXRlcy5jbGVhcigpO1xuXG4gICAgY29uc3QgTUFYX1ZJU0lCTEVfUEVSX1RJTEUgPSAxMDtcblxuICAgIGZvciAoY29uc3QgW3RpbGVJZHgsIGluZGljZXNdIG9mIHRpbGVCdWNrZXRzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZXNbdGlsZUlkeF0gfHwgdGhpcy50aWxlc1swXTtcbiAgICAgIGlmICghdGlsZSkgY29udGludWU7XG5cbiAgICAgIC8vIFNvcnQgc28gYWN0aXZlIHBsYXllciBhbmQgdXBjb21pbmcgcGxheWVycyBhcmUgYWx3YXlzIGFtb25nIHRoZSB2aXNpYmxlIG9uZXNcbiAgICAgIGluZGljZXMuc29ydCgoYSwgYikgPT4ge1xuICAgICAgICBpZiAoYSA9PT0gYWN0aXZlUGxheWVySW5kZXgpIHJldHVybiAtMTtcbiAgICAgICAgaWYgKGIgPT09IGFjdGl2ZVBsYXllckluZGV4KSByZXR1cm4gMTtcbiAgICAgICAgY29uc3QgZGEgPSAoYSAtIGFjdGl2ZVBsYXllckluZGV4ICsgcGxheWVycy5sZW5ndGgpICUgcGxheWVycy5sZW5ndGg7XG4gICAgICAgIGNvbnN0IGRiID0gKGIgLSBhY3RpdmVQbGF5ZXJJbmRleCArIHBsYXllcnMubGVuZ3RoKSAlIHBsYXllcnMubGVuZ3RoO1xuICAgICAgICByZXR1cm4gZGEgLSBkYjtcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCB2aXNpYmxlQ291bnQgPSBNYXRoLm1pbihpbmRpY2VzLmxlbmd0aCwgTUFYX1ZJU0lCTEVfUEVSX1RJTEUpO1xuICAgICAgY29uc3QgaGlkZGVuQ291bnQgPSBpbmRpY2VzLmxlbmd0aCAtIHZpc2libGVDb3VudDtcblxuICAgICAgZm9yIChsZXQgc2xvdCA9IDA7IHNsb3QgPCBpbmRpY2VzLmxlbmd0aDsgc2xvdCsrKSB7XG4gICAgICAgIGNvbnN0IHBJZHggPSBpbmRpY2VzW3Nsb3RdO1xuICAgICAgICBjb25zdCBwID0gcGxheWVyc1twSWR4XTtcbiAgICAgICAgY29uc3QgdHYgPSB0aGlzLnRva2VuVmlzdWFsc1twSWR4XTtcbiAgICAgICAgdGhpcy51cGRhdGVUb2tlbkFwcGVhcmFuY2UodHYsIHAsIHBJZHggPT09IGFjdGl2ZVBsYXllckluZGV4KTtcblxuICAgICAgICBpZiAoc2xvdCA+PSB2aXNpYmxlQ291bnQpIHtcbiAgICAgICAgICB0di5ncm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgICAgdHYuZ3JvdXAudmlzaWJsZSA9IHRydWU7XG5cbiAgICAgICAgaWYgKHZpc2libGVDb3VudCA9PT0gMSkge1xuICAgICAgICAgIHR2Lmdyb3VwLnBvc2l0aW9uLnNldCh0aWxlLngsIHRpbGUueSArIDAuMTEsIHRpbGUueik7XG4gICAgICAgICAgdHYuZ3JvdXAuc2NhbGUuc2V0U2NhbGFyKDEuMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgYW5nbGUgPSAoc2xvdCAvIHZpc2libGVDb3VudCkgKiBNYXRoLlBJICogMjtcbiAgICAgICAgICBjb25zdCByYWRpdXMgPSB2aXNpYmxlQ291bnQgPD0gNCA/IDAuNDQgOiAwLjYyO1xuICAgICAgICAgIGNvbnN0IHNjYWxlID0gdmlzaWJsZUNvdW50IDw9IDQgPyAwLjc4IDogMC42MjtcbiAgICAgICAgICB0di5ncm91cC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgICB0aWxlLnggKyBNYXRoLmNvcyhhbmdsZSkgKiByYWRpdXMsXG4gICAgICAgICAgICB0aWxlLnkgKyAwLjExLFxuICAgICAgICAgICAgdGlsZS56ICsgTWF0aC5zaW4oYW5nbGUpICogcmFkaXVzXG4gICAgICAgICAgKTtcbiAgICAgICAgICB0di5ncm91cC5zY2FsZS5zZXRTY2FsYXIoc2NhbGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQWN0aXZlIHBsYXllciBiYWRnZSBzdWJ0bHkgZWxldmF0ZWRcbiAgICAgICAgdHYuYmFkZ2VTcHJpdGUudmlzaWJsZSA9IHZpc2libGVDb3VudCA8PSA2IHx8IHBJZHggPT09IGFjdGl2ZVBsYXllckluZGV4O1xuICAgICAgfVxuXG4gICAgICBpZiAoaGlkZGVuQ291bnQgPiAwKSB7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuY3JlYXRlT3ZlcmZsb3dDb3VudFNwcml0ZShgXHU0RUQ2ICske2hpZGRlbkNvdW50fVx1NEVCQWApO1xuICAgICAgICBzcHJpdGUucG9zaXRpb24uc2V0KHRpbGUueCwgdGlsZS55ICsgMS44NSwgdGlsZS56KTtcbiAgICAgICAgdGhpcy5vdmVyZmxvd0dyb3VwLmFkZChzcHJpdGUpO1xuICAgICAgICB0aGlzLm92ZXJmbG93U3ByaXRlcy5zZXQodGlsZUlkeCwgc3ByaXRlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBhY3RpdmVseSBob3BwaW5nIHRva2VuIGNsZWFubHlcbiAgICBpZiAoaG9wT3ZlcnJpZGUpIHtcbiAgICAgIGNvbnN0IHAgPSBwbGF5ZXJzW2hvcE92ZXJyaWRlLnBsYXllckluZGV4XTtcbiAgICAgIGNvbnN0IHR2ID0gdGhpcy50b2tlblZpc3VhbHNbaG9wT3ZlcnJpZGUucGxheWVySW5kZXhdO1xuICAgICAgaWYgKHAgJiYgdHYpIHtcbiAgICAgICAgdGhpcy51cGRhdGVUb2tlbkFwcGVhcmFuY2UodHYsIHAsIHRydWUpO1xuICAgICAgICB0di5ncm91cC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgdHYuZ3JvdXAucG9zaXRpb24uc2V0KGhvcE92ZXJyaWRlLngsIGhvcE92ZXJyaWRlLnksIGhvcE92ZXJyaWRlLnopO1xuICAgICAgICB0di5ncm91cC5zY2FsZS5zZXRTY2FsYXIoMS4wNik7XG4gICAgICAgIHR2LmJhZGdlU3ByaXRlLnZpc2libGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZURpY2VBbmltYXRpb24oXG4gICAgYWN0aXZlOiBib29sZWFuLFxuICAgIHByb2dyZXNzOiBudW1iZXIsXG4gICAgdGFyZ2V0Um9sbDogbnVtYmVyLFxuICAgIGFuY2hvclRpbGVJZHg6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBpZiAoIWFjdGl2ZSkge1xuICAgICAgdGhpcy5kaWNlTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmRpY2VTaGFkb3cudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB0aWxlID0gdGhpcy50aWxlc1thbmNob3JUaWxlSWR4XSB8fCB0aGlzLnRpbGVzWzBdO1xuICAgIGlmICghdGlsZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5kaWNlTWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLmRpY2VTaGFkb3cudmlzaWJsZSA9IHRydWU7XG5cbiAgICBjb25zdCBzZXR0bGVUID0gTWF0aC5taW4oMSwgcHJvZ3Jlc3MpO1xuICAgIGNvbnN0IGJvdW5jZUhlaWdodCA9XG4gICAgICBzZXR0bGVUIDwgMC41NVxuICAgICAgICA/IE1hdGguc2luKChzZXR0bGVUIC8gMC41NSkgKiBNYXRoLlBJKSAqIDIuNVxuICAgICAgICA6IHNldHRsZVQgPCAwLjg4XG4gICAgICAgICAgPyBNYXRoLnNpbigoKHNldHRsZVQgLSAwLjU1KSAvIDAuMzMpICogTWF0aC5QSSkgKiAwLjY1XG4gICAgICAgICAgOiBzZXR0bGVUIDwgMVxuICAgICAgICAgICAgPyBNYXRoLnNpbigoKHNldHRsZVQgLSAwLjg4KSAvIDAuMTIpICogTWF0aC5QSSkgKiAwLjE2XG4gICAgICAgICAgICA6IDA7XG5cbiAgICBjb25zdCBkeCA9IHRpbGUueCArIDEuMSAqICgxIC0gc2V0dGxlVCAqIDAuMzUpO1xuICAgIGNvbnN0IGR6ID0gdGlsZS56ICsgMS4xICogKDEgLSBzZXR0bGVUICogMC4zNSk7XG4gICAgY29uc3QgZHkgPSB0aWxlLnkgKyAwLjUyICsgYm91bmNlSGVpZ2h0O1xuXG4gICAgdGhpcy5kaWNlTWVzaC5wb3NpdGlvbi5zZXQoZHgsIGR5LCBkeik7XG4gICAgdGhpcy5kaWNlU2hhZG93LnBvc2l0aW9uLnNldChkeCwgdGlsZS55ICsgMC4xMywgZHopO1xuICAgIGNvbnN0IHNoYWRvd1NjYWxlID0gTWF0aC5tYXgoMC4zNSwgMS4wIC0gYm91bmNlSGVpZ2h0ICogMC4yMik7XG4gICAgdGhpcy5kaWNlU2hhZG93LnNjYWxlLnNldFNjYWxhcihzaGFkb3dTY2FsZSk7XG5cbiAgICBjb25zdCB0YXJnZXRFdWxlciA9IHRoaXMuZ2V0RGljZVRhcmdldEV1bGVyKHRhcmdldFJvbGwpO1xuICAgIGlmIChzZXR0bGVUIDwgMSkge1xuICAgICAgY29uc3Qgc3BpbkxlZnQgPSAxIC0gc2V0dGxlVDtcbiAgICAgIHRoaXMuZGljZU1lc2gucm90YXRpb24uc2V0KFxuICAgICAgICB0YXJnZXRFdWxlci54ICsgc3BpbkxlZnQgKiBNYXRoLlBJICogNixcbiAgICAgICAgdGFyZ2V0RXVsZXIueSArIHNwaW5MZWZ0ICogTWF0aC5QSSAqIDUsXG4gICAgICAgIHRhcmdldEV1bGVyLnogKyBzcGluTGVmdCAqIE1hdGguUEkgKiA0XG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRpY2VNZXNoLnJvdGF0aW9uLmNvcHkodGFyZ2V0RXVsZXIpO1xuICAgIH1cbiAgfVxuXG4gIHNwYXduR29hbENvbmZldHRpKHRpbGVJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRpbGUgPSB0aGlzLnRpbGVzW3RpbGVJZHhdIHx8IHRoaXMudGlsZXNbdGhpcy50aWxlcy5sZW5ndGggLSAxXTtcbiAgICBpZiAoIXRpbGUpIHJldHVybjtcblxuICAgIGNvbnN0IGNvbG9ycyA9IFsnI0U4NUQ0QScsICcjRjRCNDFBJywgJyMyQkI1OUInLCAnIzNCODJGNicsICcjRUM0ODk5JywgJyNBODU1RjcnXTtcbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjE4LCAwLjEyKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjU7IGkrKykge1xuICAgICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIG1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChcbiAgICAgICAgdGlsZS54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMS42LFxuICAgICAgICB0aWxlLnkgKyAxLjQgKyBNYXRoLnJhbmRvbSgpICogMS4yLFxuICAgICAgICB0aWxlLnogKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjZcbiAgICAgICk7XG4gICAgICB0aGlzLmNvbmZldHRpR3JvdXAuYWRkKG1lc2gpO1xuICAgICAgdGhpcy5jb25mZXR0aS5wdXNoKHtcbiAgICAgICAgbWVzaCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMuOCxcbiAgICAgICAgdnk6IDIuOCArIE1hdGgucmFuZG9tKCkgKiAzLjQsXG4gICAgICAgIHZ6OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAzLjgsXG4gICAgICAgIHJ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgcnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEwLFxuICAgICAgICBsaWZlOiAyLjQgKyBNYXRoLnJhbmRvbSgpICogMC44LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlQ2FtZXJhQW5kRWZmZWN0cyhcbiAgICBkdDogbnVtYmVyLFxuICAgIHRhcmdldFdvcmxkUG9zOiBUSFJFRS5WZWN0b3IzIHwgbnVsbCxcbiAgICBpc1RpdGxlT3JiaXQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgLy8gVXBkYXRlIGNvbmZldHRpIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvbmZldHRpLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jb25mZXR0aVtpXTtcbiAgICAgIGMubGlmZSAtPSBkdDtcbiAgICAgIGMudnkgLT0gNy4yICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueCArPSBjLnZ4ICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueSArPSBjLnZ5ICogZHQ7XG4gICAgICBjLm1lc2gucG9zaXRpb24ueiArPSBjLnZ6ICogZHQ7XG4gICAgICBjLm1lc2gucm90YXRpb24ueCArPSBjLnJ4ICogZHQ7XG4gICAgICBjLm1lc2gucm90YXRpb24ueSArPSBjLnJ5ICogZHQ7XG4gICAgICBpZiAoYy5saWZlIDw9IDAgfHwgYy5tZXNoLnBvc2l0aW9uLnkgPCAtMC4yKSB7XG4gICAgICAgIHRoaXMuY29uZmV0dGlHcm91cC5yZW1vdmUoYy5tZXNoKTtcbiAgICAgICAgKGMubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NYXRlcmlhbCkuZGlzcG9zZSgpO1xuICAgICAgICB0aGlzLmNvbmZldHRpLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoaXNUaXRsZU9yYml0KSB7XG4gICAgICB0aGlzLmF1dG9PcmJpdEFuZ2xlICs9IGR0ICogMC4yNDtcbiAgICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgxNCwgTWF0aC5tYXgodGhpcy5ib3VuZHMud2lkdGgsIHRoaXMuYm91bmRzLmRlcHRoKSAqIDAuNzgpO1xuICAgICAgdGhpcy5jb250cm9scy50YXJnZXQubGVycChuZXcgVEhSRUUuVmVjdG9yMygwLCAwLjMsIDApLCAxIC0gTWF0aC5leHAoLTMgKiBkdCkpO1xuICAgICAgY29uc3QgY2FtWCA9IE1hdGguc2luKHRoaXMuYXV0b09yYml0QW5nbGUpICogc3BhbjtcbiAgICAgIGNvbnN0IGNhbVogPSBNYXRoLmNvcyh0aGlzLmF1dG9PcmJpdEFuZ2xlKSAqIHNwYW47XG4gICAgICBjb25zdCBkZXNpcmVkUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoY2FtWCwgc3BhbiAqIDAuNjgsIGNhbVopO1xuICAgICAgdGhpcy5jYW1lcmEucG9zaXRpb24ubGVycChkZXNpcmVkUG9zLCAxIC0gTWF0aC5leHAoLTMgKiBkdCkpO1xuICAgICAgdGhpcy5jb250cm9scy51cGRhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jYW1lcmFNb2RlID09PSAnZm9sbG93JyAmJiB0YXJnZXRXb3JsZFBvcyAmJiAhdGhpcy51c2VyT3JiaXRpbmcpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIE1hdGguZXhwKC01LjUgKiBkdCk7XG4gICAgICBjb25zdCBwcmV2VGFyZ2V0ID0gdGhpcy5jb250cm9scy50YXJnZXQuY2xvbmUoKTtcbiAgICAgIHRoaXMuZm9jdXNQb2ludC5sZXJwKHRhcmdldFdvcmxkUG9zLCBhbHBoYSk7XG4gICAgICBjb25zdCBkZWx0YVRhcmdldCA9IHRoaXMuZm9jdXNQb2ludC5jbG9uZSgpLnN1YihwcmV2VGFyZ2V0KTtcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LmFkZChkZWx0YVRhcmdldCk7XG5cbiAgICAgIC8vIEtlZXAgYSBjb21mb3J0YWJsZSAzcmQtcGVyc29uIGZvbGxvdyBkaXN0YW5jZSBpZiBjYW1lcmEgd2FzIHpvb21lZCB3YXkgb3V0XG4gICAgICBjb25zdCBjdXJyZW50T2Zmc2V0ID0gdGhpcy5jYW1lcmEucG9zaXRpb24uY2xvbmUoKS5zdWIodGhpcy5jb250cm9scy50YXJnZXQpO1xuICAgICAgY29uc3QgZGlzdCA9IGN1cnJlbnRPZmZzZXQubGVuZ3RoKCk7XG4gICAgICBpZiAoZGlzdCA+IDE4IHx8IGRpc3QgPCA2KSB7XG4gICAgICAgIGNvbnN0IGNsYW1wZWRPZmZzZXQgPSBjdXJyZW50T2Zmc2V0Lm5vcm1hbGl6ZSgpLm11bHRpcGx5U2NhbGFyKDEyLjUpO1xuICAgICAgICBjbGFtcGVkT2Zmc2V0LnkgPSBNYXRoLm1heCg3LjIsIGNsYW1wZWRPZmZzZXQueSk7XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmxlcnAodGhpcy5jb250cm9scy50YXJnZXQuY2xvbmUoKS5hZGQoY2xhbXBlZE9mZnNldCksIGFscGhhKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLmFkZChkZWx0YVRhcmdldCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xhbXAgT3JiaXRDb250cm9scyB0YXJnZXQgd2l0aGluIHRhYmxldG9wIGJvdW5kc1xuICAgIGNvbnN0IHBhZCA9IDY7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQueCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LngsXG4gICAgICB0aGlzLmJvdW5kcy5taW5YIC0gcGFkLFxuICAgICAgdGhpcy5ib3VuZHMubWF4WCArIHBhZFxuICAgICk7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQueiA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcChcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnosXG4gICAgICB0aGlzLmJvdW5kcy5taW5aIC0gcGFkLFxuICAgICAgdGhpcy5ib3VuZHMubWF4WiArIHBhZFxuICAgICk7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQueSA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCh0aGlzLmNvbnRyb2xzLnRhcmdldC55LCAwLCA0KTtcblxuICAgIHRoaXMuY29udHJvbHMudXBkYXRlKCk7XG4gIH1cblxuICBnZXRUaWxlV29ybGRQb3NpdGlvbih0aWxlSWR4OiBudW1iZXIpOiBUSFJFRS5WZWN0b3IzIHtcbiAgICBjb25zdCB0ID0gdGhpcy50aWxlc1t0aWxlSWR4XSB8fCB0aGlzLnRpbGVzWzBdO1xuICAgIGlmICghdCkgcmV0dXJuIG5ldyBUSFJFRS5WZWN0b3IzKDAsIDAuMywgMCk7XG4gICAgcmV0dXJuIG5ldyBUSFJFRS5WZWN0b3IzKHQueCwgdC55ICsgMC40LCB0LnopO1xuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIHRoaXMuY29udGV4dExvc3RIYW5kbGVyKTtcbiAgICB0aGlzLmNvbnRyb2xzLmRpc3Bvc2UoKTtcbiAgICB0aGlzLnJlbmRlcmVyLmRpc3Bvc2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJHcm91cChnOiBUSFJFRS5Hcm91cCk6IHZvaWQge1xuICAgIHdoaWxlIChnLmNoaWxkcmVuLmxlbmd0aCA+IDApIHtcbiAgICAgIGcucmVtb3ZlKGcuY2hpbGRyZW5bMF0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVG9rZW5WaXN1YWwocGxheWVyOiBQbGF5ZXJSdW50aW1lKTogVG9rZW5WaXN1YWwge1xuICAgIGNvbnN0IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG5cbiAgICBsZXQgYm9keU1lc2g6IFRIUkVFLk9iamVjdDNEIHwgbnVsbCA9IG51bGw7XG4gICAgaWYgKHRoaXMucGF3blRlbXBsYXRlKSB7XG4gICAgICBib2R5TWVzaCA9IHRoaXMucGF3blRlbXBsYXRlLmNsb25lKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGZhbGxiYWNrID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDAuMTgsIDAuMzQsIDEuMCwgMTYpLFxuICAgICAgICBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogcGxheWVyLmNvbG9yLCByb3VnaG5lc3M6IDAuMzUgfSlcbiAgICAgICk7XG4gICAgICBmYWxsYmFjay5wb3NpdGlvbi55ID0gMC41O1xuICAgICAgZmFsbGJhY2suY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICBib2R5TWVzaCA9IGZhbGxiYWNrO1xuICAgIH1cbiAgICBncm91cC5hZGQoYm9keU1lc2gpO1xuXG4gICAgY29uc3QgcmluZ01lc2ggPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMC40MiwgMC41NCwgMjQpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6ICcjRkZEMzRFJywgc2lkZTogVEhSRUUuRG91YmxlU2lkZSB9KVxuICAgICk7XG4gICAgcmluZ01lc2gucm90YXRpb24ueCA9IC1NYXRoLlBJICogMC41O1xuICAgIHJpbmdNZXNoLnBvc2l0aW9uLnkgPSAwLjAzO1xuICAgIHJpbmdNZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICBncm91cC5hZGQocmluZ01lc2gpO1xuXG4gICAgY29uc3Qgc3ByaXRlTWF0ID0gbmV3IFRIUkVFLlNwcml0ZU1hdGVyaWFsKHsgdHJhbnNwYXJlbnQ6IHRydWUsIGRlcHRoV3JpdGU6IGZhbHNlIH0pO1xuICAgIGNvbnN0IGJhZGdlU3ByaXRlID0gbmV3IFRIUkVFLlNwcml0ZShzcHJpdGVNYXQpO1xuICAgIGJhZGdlU3ByaXRlLnBvc2l0aW9uLnNldCgwLCAxLjU1LCAwKTtcbiAgICBiYWRnZVNwcml0ZS5zY2FsZS5zZXQoMC43NCwgMC43NCwgMSk7XG4gICAgZ3JvdXAuYWRkKGJhZGdlU3ByaXRlKTtcblxuICAgIHRoaXMudG9rZW5zR3JvdXAuYWRkKGdyb3VwKTtcbiAgICBjb25zdCB0djogVG9rZW5WaXN1YWwgPSB7IGdyb3VwLCBib2R5TWVzaCwgYmFkZ2VTcHJpdGUsIHJpbmdNZXNoLCBhdmF0YXJLZXk6ICcnIH07XG4gICAgdGhpcy51cGRhdGVUb2tlbkFwcGVhcmFuY2UodHYsIHBsYXllciwgZmFsc2UpO1xuICAgIHJldHVybiB0djtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVG9rZW5BcHBlYXJhbmNlKHR2OiBUb2tlblZpc3VhbCwgcGxheWVyOiBQbGF5ZXJSdW50aW1lLCBpc0FjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHR2LnJpbmdNZXNoLnZpc2libGUgPSBpc0FjdGl2ZTtcbiAgICBpZiAodHYuYm9keU1lc2gpIHtcbiAgICAgIHR2LmJvZHlNZXNoLnRyYXZlcnNlKChvYmopID0+IHtcbiAgICAgICAgaWYgKChvYmogYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgICAgY29uc3QgbSA9IG9iaiBhcyBUSFJFRS5NZXNoO1xuICAgICAgICAgIGlmICghbS51c2VyRGF0YS50aW50ZWRNYXQgfHwgbS51c2VyRGF0YS50aW50ZWRDb2xvciAhPT0gcGxheWVyLmNvbG9yKSB7XG4gICAgICAgICAgICBtLm1hdGVyaWFsID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgICAgICAgICAgY29sb3I6IHBsYXllci5jb2xvcixcbiAgICAgICAgICAgICAgcm91Z2huZXNzOiAwLjMsXG4gICAgICAgICAgICAgIG1ldGFsbmVzczogMC4wOCxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgbS51c2VyRGF0YS50aW50ZWRNYXQgPSB0cnVlO1xuICAgICAgICAgICAgbS51c2VyRGF0YS50aW50ZWRDb2xvciA9IHBsYXllci5jb2xvcjtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IGF2YXRhcktleSA9IGAke3BsYXllci5jb2xvcn18JHtwbGF5ZXIuYXZhdGFyUHJlc2V0fXwke3BsYXllci5hdmF0YXJEYXRhVXJsIHx8ICcnfXwke2lzQWN0aXZlID8gJzEnIDogJzAnfWA7XG4gICAgaWYgKHR2LmF2YXRhcktleSAhPT0gYXZhdGFyS2V5KSB7XG4gICAgICB0di5hdmF0YXJLZXkgPSBhdmF0YXJLZXk7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLmdldEF2YXRhclRleHR1cmUocGxheWVyLCBpc0FjdGl2ZSk7XG4gICAgICAodHYuYmFkZ2VTcHJpdGUubWF0ZXJpYWwgYXMgVEhSRUUuU3ByaXRlTWF0ZXJpYWwpLm1hcCA9IHRleDtcbiAgICAgICh0di5iYWRnZVNwcml0ZS5tYXRlcmlhbCBhcyBUSFJFRS5TcHJpdGVNYXRlcmlhbCkubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgICB0di5iYWRnZVNwcml0ZS5wb3NpdGlvbi55ID0gaXNBY3RpdmUgPyAxLjcyIDogMS41MjtcbiAgICBjb25zdCBzID0gaXNBY3RpdmUgPyAwLjg4IDogMC43O1xuICAgIHR2LmJhZGdlU3ByaXRlLnNjYWxlLnNldChzLCBzLCAxKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QXZhdGFyVGV4dHVyZShwbGF5ZXI6IFBsYXllclJ1bnRpbWUsIGlzQWN0aXZlOiBib29sZWFuKTogVEhSRUUuVGV4dHVyZSB7XG4gICAgY29uc3Qga2V5ID0gYCR7cGxheWVyLmNvbG9yfXwke3BsYXllci5hdmF0YXJQcmVzZXR9fCR7cGxheWVyLmF2YXRhckRhdGFVcmwgfHwgJyd9fCR7aXNBY3RpdmUgPyAnMScgOiAnMCd9YDtcbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMuYXZhdGFyVGV4Q2FjaGUuZ2V0KGtleSk7XG4gICAgaWYgKGV4aXN0aW5nKSByZXR1cm4gZXhpc3Rpbmc7XG5cbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICBjYW52YXMud2lkdGggPSAxMjg7XG4gICAgY2FudmFzLmhlaWdodCA9IDEyODtcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgICBjb25zdCBkcmF3QmFkZ2UgPSAoaW1nPzogSFRNTEltYWdlRWxlbWVudCkgPT4ge1xuICAgICAgY3R4LmNsZWFyUmVjdCgwLCAwLCAxMjgsIDEyOCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyg2NCwgNjQsIDU2LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcGxheWVyLmNvbG9yO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0FjdGl2ZSA/IDEwIDogNztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQWN0aXZlID8gJyNGRkQzNEUnIDogJyM0QTJEMUEnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDY0LCA2NCwgNDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5jbGlwKCk7XG5cbiAgICAgIGlmIChpbWcpIHtcbiAgICAgICAgY3R4LmRyYXdJbWFnZShpbWcsIDE2LCAxNiwgOTYsIDk2KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGNyc7XG4gICAgICAgIGN0eC5maWxsUmVjdCgxNCwgMTQsIDEwMCwgMTAwKTtcbiAgICAgICAgY29uc3QgcHJlc2V0ID0gUFJFU0VUX0FWQVRBUlMuZmluZCgoYSkgPT4gYS5pZCA9PT0gcGxheWVyLmF2YXRhclByZXNldCkgfHwgUFJFU0VUX0FWQVRBUlNbMF07XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBwbGF5ZXIuY29sb3I7XG4gICAgICAgIGN0eC5mb250ID0gJ2JvbGQgNThweCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChwcmVzZXQuc3ltYm9sLCA2NCwgNjgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9O1xuXG4gICAgZHJhd0JhZGdlKCk7XG4gICAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoY2FudmFzKTtcbiAgICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMuYXZhdGFyVGV4Q2FjaGUuc2V0KGtleSwgdGV4KTtcblxuICAgIGlmIChwbGF5ZXIuYXZhdGFyRGF0YVVybCkge1xuICAgICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgICBkcmF3QmFkZ2UoaW1nKTtcbiAgICAgICAgdGV4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH07XG4gICAgICBpbWcuc3JjID0gcGxheWVyLmF2YXRhckRhdGFVcmw7XG4gICAgfVxuXG4gICAgcmV0dXJuIHRleDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0VGlsZUxhYmVsVGV4dHVyZShcbiAgICBpbmRleDogbnVtYmVyLFxuICAgIHRpbGVDb3VudDogbnVtYmVyLFxuICAgIGV2OiBUaWxlRXZlbnREZWYsXG4gICAgaXNTdGFydDogYm9vbGVhbixcbiAgICBpc0dvYWw6IGJvb2xlYW5cbiAgKTogVEhSRUUuQ2FudmFzVGV4dHVyZSB7XG4gICAgY29uc3Qga2V5ID0gYCR7aW5kZXh9fCR7dGlsZUNvdW50fXwke2V2LmlkfXwke2V2LmNvbG9yfXwke2V2Lmljb259fCR7ZXYubmFtZX1gO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gdGhpcy50aWxlVGV4Q2FjaGUuZ2V0KGtleSk7XG4gICAgaWYgKGV4aXN0aW5nKSByZXR1cm4gZXhpc3Rpbmc7XG5cbiAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICBjYW52YXMud2lkdGggPSAyNTY7XG4gICAgY2FudmFzLmhlaWdodCA9IDI1NjtcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gaXNTdGFydCA/ICcjRDhGQUYxJyA6IGlzR29hbCA/ICcjRkZGMkIyJyA6ICcjRkZGREY3JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgMjU2LCAyNTYpO1xuXG4gICAgLy8gQ29sb3JlZCBoZWFkZXIgYmFyXG4gICAgY29uc3QgYWNjZW50ID0gaXNTdGFydCA/ICcjMUI5QTgzJyA6IGlzR29hbCA/ICcjRDk5MzA0JyA6IGV2LmlkID09PSAnbm9ybWFsJyA/ICcjRDZCODhDJyA6IGV2LmNvbG9yO1xuICAgIGN0eC5maWxsU3R5bGUgPSBhY2NlbnQ7XG4gICAgY3R4LmZpbGxSZWN0KDEwLCAxMCwgMjM2LCA1Nik7XG5cbiAgICAvLyBUaWxlIGluZGV4XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHguZm9udCA9ICdib2xkIDM0cHggc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjb25zdCB0b3BMYWJlbCA9IGlzU3RhcnQgPyAnU1RBUlQnIDogaXNHb2FsID8gJ0dPQUwhJyA6IGAke2luZGV4fWA7XG4gICAgY3R4LmZpbGxUZXh0KHRvcExhYmVsLCAxMjgsIDM5KTtcblxuICAgIC8vIENlbnRlciBiYWRnZSAvIGljb25cbiAgICBjdHguZmlsbFN0eWxlID0gaXNTdGFydCA/ICcjMTU3QTY3JyA6IGlzR29hbCA/ICcjQjQ2OTAwJyA6IGV2LmlkID09PSAnbm9ybWFsJyA/ICcjQTY4ODYzJyA6IGV2LmNvbG9yO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgNjRweCBzYW5zLXNlcmlmJztcbiAgICBjb25zdCBjZW50ZXJTeW1ib2wgPSBpc1N0YXJ0ID8gJ1x1MjY5MScgOiBpc0dvYWwgPyAnXHUyNjVCJyA6IGV2Lmljb24gfHwgJ1x1MjYwNSc7XG4gICAgY3R4LmZpbGxUZXh0KGNlbnRlclN5bWJvbCwgMTI4LCAxMzQpO1xuXG4gICAgLy8gU2hvcnQgYm90dG9tIGxhYmVsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjM0IyNTE2JztcbiAgICBjdHguZm9udCA9ICdib2xkIDI0cHggc2Fucy1zZXJpZic7XG4gICAgY29uc3QgYm90dG9tVGV4dCA9IGlzU3RhcnRcbiAgICAgID8gJ1x1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOCdcbiAgICAgIDogaXNHb2FsXG4gICAgICAgID8gYFx1MzBCNFx1MzBGQ1x1MzBFQiAoJHt0aWxlQ291bnR9KWBcbiAgICAgICAgOiBldi5pZCA9PT0gJ25vcm1hbCdcbiAgICAgICAgICA/ICcnXG4gICAgICAgICAgOiBldi5uYW1lO1xuICAgIGlmIChib3R0b21UZXh0KSB7XG4gICAgICBjdHguZmlsbFRleHQoYm90dG9tVGV4dCwgMTI4LCAyMTQsIDIyNCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGJvcmRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjN0Q0RTJEJztcbiAgICBjdHgubGluZVdpZHRoID0gODtcbiAgICBjdHguc3Ryb2tlUmVjdCg0LCA0LCAyNDgsIDI0OCk7XG5cbiAgICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGV4LmFuaXNvdHJvcHkgPSA0O1xuICAgIHRoaXMudGlsZVRleENhY2hlLnNldChrZXksIHRleCk7XG4gICAgcmV0dXJuIHRleDtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlT3ZlcmZsb3dDb3VudFNwcml0ZSh0ZXh0OiBzdHJpbmcpOiBUSFJFRS5TcHJpdGUge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIGNhbnZhcy53aWR0aCA9IDE5MjtcbiAgICBjYW52YXMuaGVpZ2h0ID0gNjQ7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzRBMkQxQSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoNiwgNiwgMTgwLCA1MiwgMjQpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGRkQzNEUnO1xuICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGNyc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCAyNnB4IHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIDk2LCAzMyk7XG5cbiAgICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgY29uc3Qgc3ByaXRlID0gbmV3IFRIUkVFLlNwcml0ZShuZXcgVEhSRUUuU3ByaXRlTWF0ZXJpYWwoeyBtYXA6IHRleCwgdHJhbnNwYXJlbnQ6IHRydWUgfSkpO1xuICAgIHNwcml0ZS5zY2FsZS5zZXQoMS43NSwgMC41OCwgMSk7XG4gICAgcmV0dXJuIHNwcml0ZTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlRGljZU1lc2goKTogeyBtZXNoOiBUSFJFRS5NZXNoOyBzaGFkb3c6IFRIUkVFLk1lc2ggfSB7XG4gICAgLy8gQm94R2VvbWV0cnkgZmFjZSBtYXRlcmlhbCBvcmRlcjogK1goMyksIC1YKDQpLCArWSgxKSwgLVkoNiksICtaKDIpLCAtWig1KVxuICAgIGNvbnN0IGZhY2VWYWx1ZXMgPSBbMywgNCwgMSwgNiwgMiwgNV07XG4gICAgY29uc3QgbWF0ZXJpYWxzID0gZmFjZVZhbHVlcy5tYXAoKHZhbCkgPT4ge1xuICAgICAgY29uc3QgYyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgICAgYy53aWR0aCA9IDEyODtcbiAgICAgIGMuaGVpZ2h0ID0gMTI4O1xuICAgICAgY29uc3QgY3R4ID0gYy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZGRkRGNyc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMTI4LCAxMjgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNDNTlCNkQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDg7XG4gICAgICBjdHguc3Ryb2tlUmVjdCg0LCA0LCAxMjAsIDEyMCk7XG5cbiAgICAgIGNvbnN0IHBpcENvb3JkczogUmVjb3JkPG51bWJlciwgQXJyYXk8W251bWJlciwgbnVtYmVyXT4+ID0ge1xuICAgICAgICAxOiBbWzY0LCA2NF1dLFxuICAgICAgICAyOiBbWzM2LCAzNl0sIFs5MiwgOTJdXSxcbiAgICAgICAgMzogW1szNiwgMzZdLCBbNjQsIDY0XSwgWzkyLCA5Ml1dLFxuICAgICAgICA0OiBbWzM2LCAzNl0sIFs5MiwgMzZdLCBbMzYsIDkyXSwgWzkyLCA5Ml1dLFxuICAgICAgICA1OiBbWzM2LCAzNl0sIFs5MiwgMzZdLCBbNjQsIDY0XSwgWzM2LCA5Ml0sIFs5MiwgOTJdXSxcbiAgICAgICAgNjogW1szNiwgMzJdLCBbOTIsIDMyXSwgWzM2LCA2NF0sIFs5MiwgNjRdLCBbMzYsIDk2XSwgWzkyLCA5Nl1dLFxuICAgICAgfTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB2YWwgPT09IDEgPyAnI0U4NUQ0QScgOiAnIzJGMUYxNCc7XG4gICAgICBjb25zdCByID0gdmFsID09PSAxID8gMTggOiAxMTtcbiAgICAgIGZvciAoY29uc3QgW3B4LCBweV0gb2YgcGlwQ29vcmRzW3ZhbF0pIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHB4LCBweSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgICAgY29uc3QgdGV4ID0gbmV3IFRIUkVFLkNhbnZhc1RleHR1cmUoYyk7XG4gICAgICB0ZXguY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgcmV0dXJuIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IG1hcDogdGV4LCByb3VnaG5lc3M6IDAuMjUsIG1ldGFsbmVzczogMC4wNSB9KTtcbiAgICB9KTtcblxuICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC44NCwgMC44NCwgMC44NCksIG1hdGVyaWFscyk7XG4gICAgbWVzaC5jYXN0U2hhZG93ID0gdHJ1ZTtcblxuICAgIGNvbnN0IHNoYWRvdyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkNpcmNsZUdlb21ldHJ5KDAuNTUsIDIwKSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiAweDJmMWYxNCwgdHJhbnNwYXJlbnQ6IHRydWUsIG9wYWNpdHk6IDAuMjggfSlcbiAgICApO1xuICAgIHNoYWRvdy5yb3RhdGlvbi54ID0gLU1hdGguUEkgKiAwLjU7XG4gICAgcmV0dXJuIHsgbWVzaCwgc2hhZG93IH07XG4gIH1cblxuICBwcml2YXRlIGdldERpY2VUYXJnZXRFdWxlcihyb2xsOiBudW1iZXIpOiBUSFJFRS5FdWxlciB7XG4gICAgLy8gRmFjZXM6ICtYOjMsIC1YOjQsICtZOjEsIC1ZOjYsICtaOjIsIC1aOjVcbiAgICBzd2l0Y2ggKHJvbGwpIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIG5ldyBUSFJFRS5FdWxlcigwLCAwLCAwKTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIG5ldyBUSFJFRS5FdWxlcihNYXRoLlBJLCAwLCAwKTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIG5ldyBUSFJFRS5FdWxlcigtTWF0aC5QSSAqIDAuNSwgMCwgMCk7XG4gICAgICBjYXNlIDU6IHJldHVybiBuZXcgVEhSRUUuRXVsZXIoTWF0aC5QSSAqIDAuNSwgMCwgMCk7XG4gICAgICBjYXNlIDM6IHJldHVybiBuZXcgVEhSRUUuRXVsZXIoMCwgMCwgTWF0aC5QSSAqIDAuNSk7XG4gICAgICBjYXNlIDQ6IHJldHVybiBuZXcgVEhSRUUuRXVsZXIoMCwgMCwgLU1hdGguUEkgKiAwLjUpO1xuICAgICAgZGVmYXVsdDogcmV0dXJuIG5ldyBUSFJFRS5FdWxlcigwLCAwLCAwKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEJvYXJkVGlsZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBCb2FyZEJvdW5kcyB7XG4gIG1pblg6IG51bWJlcjtcbiAgbWF4WDogbnVtYmVyO1xuICBtaW5aOiBudW1iZXI7XG4gIG1heFo6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgZGVwdGg6IG51bWJlcjtcbiAgY2VudGVyWDogbnVtYmVyO1xuICBjZW50ZXJaOiBudW1iZXI7XG59XG5cbmNvbnN0IFRJTEVfU1RFUCA9IDIuNjU7XG5cbi8qKlxuICogR2VuZXJhdGVzIGEgY2xlYW4gd2luZGluZyBzZXJwZW50aW5lIHRhYmxldG9wIHBhdGggZnJvbSB0aWxlIDAgKFN0YXJ0KSB0byB0aWxlQ291bnQgKEdvYWwpLlxuICogU2NhbGVzIGdyYWNlZnVsbHkgZnJvbSAxMCB0aWxlcyB0byAxMDAgdGlsZXMgd2l0aG91dCBvdmVybGFwcGluZyB0aWxlcy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkQm9hcmRMYXlvdXQoXG4gIHRpbGVDb3VudDogbnVtYmVyLFxuICB0aWxlQXNzaWdubWVudHM6IFJlY29yZDxudW1iZXIsIHN0cmluZz5cbik6IHsgdGlsZXM6IEJvYXJkVGlsZURhdGFbXTsgYm91bmRzOiBCb2FyZEJvdW5kcyB9IHtcbiAgY29uc3QgdG90YWxOb2RlcyA9IHRpbGVDb3VudCArIDE7IC8vIDAgKFN0YXJ0KSAuLiB0aWxlQ291bnQgKEdvYWwpXG4gIGNvbnN0IGNvbHMgPSBNYXRoLm1heCg0LCBNYXRoLm1pbigxMiwgTWF0aC5jZWlsKE1hdGguc3FydCh0b3RhbE5vZGVzICogMS40NSkpKSk7XG5cbiAgY29uc3QgcmF3UG9pbnRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB6OiBudW1iZXIgfT4gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3RhbE5vZGVzOyBpKyspIHtcbiAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGkgLyBjb2xzKTtcbiAgICBjb25zdCBjb2xJblJvdyA9IGkgJSBjb2xzO1xuICAgIGNvbnN0IGlzRXZlblJvdyA9IHJvdyAlIDIgPT09IDA7XG4gICAgY29uc3QgY29sID0gaXNFdmVuUm93ID8gY29sSW5Sb3cgOiBjb2xzIC0gMSAtIGNvbEluUm93O1xuXG4gICAgLy8gR2VudGxlIG9yZ2FuaWMgY3VydmUgc28gdGhlIHNlcnBlbnRpbmUgYm9hcmQgZmVlbHMgaGFuZGNyYWZ0ZWRcbiAgICBjb25zdCBjdXJ2ZVogPSBNYXRoLnNpbigoY29sIC8gTWF0aC5tYXgoMSwgY29scyAtIDEpKSAqIE1hdGguUEkpICogMC40NSAqIChpc0V2ZW5Sb3cgPyAtMSA6IDEpO1xuICAgIGNvbnN0IHggPSBjb2wgKiBUSUxFX1NURVA7XG4gICAgY29uc3QgeiA9IHJvdyAqIChUSUxFX1NURVAgKiAxLjE4KSArIGN1cnZlWjtcbiAgICBjb25zdCB5ID0gMC4xNCArIE1hdGguc2luKGkgKiAwLjU1KSAqIDAuMDQ7XG4gICAgcmF3UG9pbnRzLnB1c2goeyB4LCB5LCB6IH0pO1xuICB9XG5cbiAgbGV0IG1pblggPSBJbmZpbml0eTtcbiAgbGV0IG1heFggPSAtSW5maW5pdHk7XG4gIGxldCBtaW5aID0gSW5maW5pdHk7XG4gIGxldCBtYXhaID0gLUluZmluaXR5O1xuICBmb3IgKGNvbnN0IHAgb2YgcmF3UG9pbnRzKSB7XG4gICAgaWYgKHAueCA8IG1pblgpIG1pblggPSBwLng7XG4gICAgaWYgKHAueCA+IG1heFgpIG1heFggPSBwLng7XG4gICAgaWYgKHAueiA8IG1pblopIG1pblogPSBwLno7XG4gICAgaWYgKHAueiA+IG1heFopIG1heFogPSBwLno7XG4gIH1cblxuICBjb25zdCBjeCA9IChtaW5YICsgbWF4WCkgKiAwLjU7XG4gIGNvbnN0IGN6ID0gKG1pblogKyBtYXhaKSAqIDAuNTtcblxuICBjb25zdCB0aWxlczogQm9hcmRUaWxlRGF0YVtdID0gcmF3UG9pbnRzLm1hcCgocCwgaSkgPT4gKHtcbiAgICBpbmRleDogaSxcbiAgICB4OiBwLnggLSBjeCxcbiAgICB5OiBwLnksXG4gICAgejogcC56IC0gY3osXG4gICAgZXZlbnRJZDogaSA9PT0gMCB8fCBpID09PSB0aWxlQ291bnQgPyAnbm9ybWFsJyA6IHRpbGVBc3NpZ25tZW50c1tpXSB8fCAnbm9ybWFsJyxcbiAgfSkpO1xuXG4gIGNvbnN0IHdpZHRoID0gTWF0aC5tYXgoOCwgbWF4WCAtIG1pblggKyA2LjUpO1xuICBjb25zdCBkZXB0aCA9IE1hdGgubWF4KDgsIG1heFogLSBtaW5aICsgNi41KTtcblxuICByZXR1cm4ge1xuICAgIHRpbGVzLFxuICAgIGJvdW5kczoge1xuICAgICAgbWluWDogLXdpZHRoICogMC41LFxuICAgICAgbWF4WDogd2lkdGggKiAwLjUsXG4gICAgICBtaW5aOiAtZGVwdGggKiAwLjUsXG4gICAgICBtYXhaOiBkZXB0aCAqIDAuNSxcbiAgICAgIHdpZHRoLFxuICAgICAgZGVwdGgsXG4gICAgICBjZW50ZXJYOiAwLFxuICAgICAgY2VudGVyWjogMCxcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IGF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCVUlMVElOX0VWRU5UUyB9IGZyb20gJy4vY29uc3RhbnRzJztcbmltcG9ydCB7IFN1Z29yb2t1U2NlbmUzRCB9IGZyb20gJy4vc2NlbmUzZCc7XG5pbXBvcnQgdHlwZSB7XG4gIEJhbm5lclN0YXRlLFxuICBCb2FyZFRpbGVEYXRhLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU2V0dGluZ3MsXG4gIFBsYXllclJ1bnRpbWUsXG4gIFRpbGVFdmVudERlZixcbiAgVHVyblBoYXNlLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEhvcFNlcXVlbmNlIHtcbiAgc3RlcHM6IG51bWJlcltdOyAvLyB0aWxlIGluZGljZXMgdG8gaG9wIHRocm91Z2ggc2VxdWVudGlhbGx5XG4gIGN1cnJlbnRTdGVwSWR4OiBudW1iZXI7XG4gIHN0ZXBFbGFwc2VkOiBudW1iZXI7XG4gIHN0ZXBEdXJhdGlvbjogbnVtYmVyO1xuICBvbkNvbXBsZXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU3Vnb3Jva3VFbmdpbmUge1xuICBwcml2YXRlIHNjZW5lM2Q6IFN1Z29yb2t1U2NlbmUzRDtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHNldHRpbmdzOiBHYW1lU2V0dGluZ3M7XG4gIHByaXZhdGUgZXZlbnRzOiBUaWxlRXZlbnREZWZbXSA9IFsuLi5CVUlMVElOX0VWRU5UU107XG4gIHByaXZhdGUgZXZlbnRzQnlJZCA9IG5ldyBNYXA8c3RyaW5nLCBUaWxlRXZlbnREZWY+KCk7XG4gIHByaXZhdGUgdGlsZXM6IEJvYXJkVGlsZURhdGFbXSA9IFtdO1xuXG4gIHByaXZhdGUgcGxheWVyczogUGxheWVyUnVudGltZVtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlUGxheWVySW5kZXggPSAwO1xuICBwcml2YXRlIGZpbmlzaGVkQ291bnQgPSAwO1xuICBwcml2YXRlIHR1cm5Db3VudCA9IDE7XG4gIHByaXZhdGUgdHVyblBoYXNlOiBUdXJuUGhhc2UgPSAnd2FpdGluZ19yb2xsJztcbiAgcHJpdmF0ZSBsYXN0Um9sbDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ1JvbGw6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBoYXNlVGltZXIgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYXV0b1JvbGxNb2RlOiAnb2ZmJyB8ICdub3JtYWwnIHwgJ2Zhc3QnID0gJ29mZic7XG4gIHByaXZhdGUgYmFubmVyOiBCYW5uZXJTdGF0ZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvcFNlcTogSG9wU2VxdWVuY2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkaWNlQW5jaG9yVGlsZSA9IDA7XG4gIHByaXZhdGUgY2hhaW5FdmVudERlcHRoID0gMDtcbiAgcHJpdmF0ZSBpc0JvbnVzUm9sbFBlbmRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpbkNhdGNoVXBUdXJuID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBvblVpQ2hhbmdlOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lM2Q6IFN1Z29yb2t1U2NlbmUzRCwgaW5pdGlhbFNldHRpbmdzOiBHYW1lU2V0dGluZ3MsIG9uVWlDaGFuZ2U6ICgpID0+IHZvaWQpIHtcbiAgICB0aGlzLnNjZW5lM2QgPSBzY2VuZTNkO1xuICAgIHRoaXMuc2V0dGluZ3MgPSBpbml0aWFsU2V0dGluZ3M7XG4gICAgdGhpcy5vblVpQ2hhbmdlID0gb25VaUNoYW5nZTtcbiAgICB0aGlzLnJlYnVpbGRFdmVudE1hcCgpO1xuICAgIHRoaXMucmVidWlsZEJvYXJkUHJldmlldygpO1xuICAgIHRoaXMucmVzZXRNYXRjaChmYWxzZSk7XG4gIH1cblxuICBzZXRDdXN0b21FdmVudHMoY3VzdG9tRXZlbnRzOiBUaWxlRXZlbnREZWZbXSk6IHZvaWQge1xuICAgIHRoaXMuZXZlbnRzID0gWy4uLkJVSUxUSU5fRVZFTlRTLCAuLi5jdXN0b21FdmVudHNdO1xuICAgIHRoaXMucmVidWlsZEV2ZW50TWFwKCk7XG4gICAgdGhpcy5yZWJ1aWxkQm9hcmRQcmV2aWV3KCk7XG4gIH1cblxuICBnZXRFdmVudHMoKTogVGlsZUV2ZW50RGVmW10ge1xuICAgIHJldHVybiB0aGlzLmV2ZW50cztcbiAgfVxuXG4gIGdldEV2ZW50c01hcCgpOiBNYXA8c3RyaW5nLCBUaWxlRXZlbnREZWY+IHtcbiAgICByZXR1cm4gdGhpcy5ldmVudHNCeUlkO1xuICB9XG5cbiAgYWRkQ3VzdG9tRXZlbnQoZXY6IFRpbGVFdmVudERlZik6IHZvaWQge1xuICAgIHRoaXMuZXZlbnRzLnB1c2goZXYpO1xuICAgIGlmICghdGhpcy5zZXR0aW5ncy5lbmFibGVkRXZlbnRJZHMuaW5jbHVkZXMoZXYuaWQpKSB7XG4gICAgICB0aGlzLnNldHRpbmdzLmVuYWJsZWRFdmVudElkcy5wdXNoKGV2LmlkKTtcbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkRXZlbnRNYXAoKTtcbiAgICB0aGlzLnJlYnVpbGRCb2FyZFByZXZpZXcoKTtcbiAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgfVxuXG4gIHJlbW92ZUN1c3RvbUV2ZW50KGlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmV2ZW50cyA9IHRoaXMuZXZlbnRzLmZpbHRlcigoZSkgPT4gZS5pZCAhPT0gaWQgfHwgZS5pc0J1aWx0aW4pO1xuICAgIHRoaXMuc2V0dGluZ3MuZW5hYmxlZEV2ZW50SWRzID0gdGhpcy5zZXR0aW5ncy5lbmFibGVkRXZlbnRJZHMuZmlsdGVyKChlaWQpID0+IGVpZCAhPT0gaWQpO1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKHRoaXMuc2V0dGluZ3MudGlsZUFzc2lnbm1lbnRzKSkge1xuICAgICAgaWYgKHYgPT09IGlkKSB7XG4gICAgICAgIHRoaXMuc2V0dGluZ3MudGlsZUFzc2lnbm1lbnRzW051bWJlcihrKV0gPSAnbm9ybWFsJztcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5yZWJ1aWxkRXZlbnRNYXAoKTtcbiAgICB0aGlzLnJlYnVpbGRCb2FyZFByZXZpZXcoKTtcbiAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgfVxuXG4gIGdldFNldHRpbmdzKCk6IEdhbWVTZXR0aW5ncyB7XG4gICAgcmV0dXJuIHRoaXMuc2V0dGluZ3M7XG4gIH1cblxuICB1cGRhdGVTZXR0aW5ncyhuZXh0OiBHYW1lU2V0dGluZ3MpOiB2b2lkIHtcbiAgICB0aGlzLnNldHRpbmdzID0gbmV4dDtcbiAgICB0aGlzLnJlYnVpbGRCb2FyZFByZXZpZXcoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHwgdGhpcy5zY3JlZW4gPT09ICdzZXR1cCcpIHtcbiAgICAgIHRoaXMucmVzZXRNYXRjaChmYWxzZSk7XG4gICAgfVxuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgc2V0RXF1YWxpemVKb2luUm9sbHMoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHMgPSBlbmFibGVkO1xuICAgIGlmICghZW5hYmxlZCkge1xuICAgICAgdGhpcy5jYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuaW5DYXRjaFVwVHVybiA9IGZhbHNlO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmdldEFjdGl2ZVBsYXllcigpO1xuICAgICAgaWYgKGFjdGl2ZT8uaXNMYXRlSm9pbmVyICYmIHRoaXMuZ2V0TWF4T3RoZXJUdXJucyhhY3RpdmUuaW5kZXgpIC0gYWN0aXZlLnR1cm5zVGFrZW4gPj0gMikge1xuICAgICAgICB0aGlzLmluQ2F0Y2hVcFR1cm4gPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgfVxuXG4gIHNldEV4YWN0R29hbChlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zZXR0aW5ncy5leGFjdEdvYWwgPSBlbmFibGVkO1xuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgZ2V0TWF4T3RoZXJUdXJucyhwbGF5ZXJJbmRleDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgbWF4ID0gMDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wbGF5ZXJzKSB7XG4gICAgICBpZiAocC5pbmRleCAhPT0gcGxheWVySW5kZXggJiYgcC50dXJuc1Rha2VuID4gbWF4KSB7XG4gICAgICAgIG1heCA9IHAudHVybnNUYWtlbjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG1heDtcbiAgfVxuXG4gIGdldE1heEN1cnJlbnRUdXJucygpOiBudW1iZXIge1xuICAgIGxldCBtYXggPSAwO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBsYXllcnMpIHtcbiAgICAgIGlmIChwLnR1cm5zVGFrZW4gPiBtYXgpIHtcbiAgICAgICAgbWF4ID0gcC50dXJuc1Rha2VuO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbWF4O1xuICB9XG5cbiAgZ2V0UmVtYWluaW5nQ2F0Y2hVcFJvbGxzKHBsYXllcjogUGxheWVyUnVudGltZSB8IG51bGwpOiBudW1iZXIge1xuICAgIGlmICghcGxheWVyIHx8IHBsYXllci5maW5pc2hlZCB8fCAhdGhpcy5zZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscyB8fCAhcGxheWVyLmlzTGF0ZUpvaW5lcikge1xuICAgICAgcmV0dXJuIDA7XG4gICAgfVxuICAgIGNvbnN0IGRpZmYgPSBNYXRoLm1heCgwLCB0aGlzLmdldE1heE90aGVyVHVybnMocGxheWVyLmluZGV4KSAtIHBsYXllci50dXJuc1Rha2VuKTtcbiAgICBpZiAocGxheWVyLmluZGV4ID09PSB0aGlzLmFjdGl2ZVBsYXllckluZGV4ICYmIHRoaXMuaW5DYXRjaFVwVHVybikge1xuICAgICAgcmV0dXJuIGRpZmY7XG4gICAgfVxuICAgIHJldHVybiBkaWZmID49IDIgPyBkaWZmIDogMDtcbiAgfVxuXG4gIGlzQ2F0Y2hVcEJ1cnN0QWN0aXZlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmNhdGNoVXBCdXJzdEFjdGl2ZTtcbiAgfVxuXG4gIGdldFN1Z2dlc3RlZEpvaW5Qb3NpdGlvbnMoKTogeyBzdGFydDogbnVtYmVyOyB0YWlsOiBudW1iZXI7IGF2ZXJhZ2U6IG51bWJlciB9IHtcbiAgICBjb25zdCBtYXhUaWxlID0gTWF0aC5tYXgoMCwgdGhpcy5zZXR0aW5ncy50aWxlQ291bnQgLSAxKTtcbiAgICBjb25zdCB1bmZpbmlzaGVkID0gdGhpcy5wbGF5ZXJzLmZpbHRlcigocCkgPT4gIXAuZmluaXNoZWQpO1xuICAgIGNvbnN0IHRhaWxSYXcgPVxuICAgICAgdW5maW5pc2hlZC5sZW5ndGggPiAwXG4gICAgICAgID8gTWF0aC5taW4oLi4udW5maW5pc2hlZC5tYXAoKHApID0+IHAucG9zaXRpb24pKVxuICAgICAgICA6IDA7XG4gICAgY29uc3Qgc3VtID0gdGhpcy5wbGF5ZXJzLnJlZHVjZSgoYWNjLCBwKSA9PiBhY2MgKyBwLnBvc2l0aW9uLCAwKTtcbiAgICBjb25zdCBhdmdSYXcgPSB0aGlzLnBsYXllcnMubGVuZ3RoID4gMCA/IE1hdGgucm91bmQoc3VtIC8gdGhpcy5wbGF5ZXJzLmxlbmd0aCkgOiAwO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHN0YXJ0OiAwLFxuICAgICAgdGFpbDogTWF0aC5tYXgoMCwgTWF0aC5taW4obWF4VGlsZSwgdGFpbFJhdykpLFxuICAgICAgYXZlcmFnZTogTWF0aC5tYXgoMCwgTWF0aC5taW4obWF4VGlsZSwgYXZnUmF3KSksXG4gICAgfTtcbiAgfVxuXG4gIGFkZE1pZEdhbWVQbGF5ZXIoXG4gICAgY29uZmlnOiBpbXBvcnQoJy4vdHlwZXMnKS5QbGF5ZXJDb25maWcsXG4gICAgcG9zaXRpb25Nb2RlOiBpbXBvcnQoJy4vdHlwZXMnKS5NaWRHYW1lSm9pblBvc2l0aW9uTW9kZVxuICApOiBQbGF5ZXJSdW50aW1lIHwgbnVsbCB7XG4gICAgaWYgKHRoaXMucGxheWVycy5sZW5ndGggPj0gMTAwKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBzdWdnZXN0ZWQgPSB0aGlzLmdldFN1Z2dlc3RlZEpvaW5Qb3NpdGlvbnMoKTtcbiAgICBjb25zdCBzdGFydFBvcyA9IHN1Z2dlc3RlZFtwb3NpdGlvbk1vZGVdO1xuICAgIGNvbnN0IG5ld0luZGV4ID0gdGhpcy5wbGF5ZXJzLmxlbmd0aDtcbiAgICBjb25zdCBjbGVhbk5hbWUgPSBjb25maWcubmFtZS50cmltKCkgfHwgYFx1MzBEN1x1MzBFQ1x1MzBBNFx1MzBFNFx1MzBGQyR7bmV3SW5kZXggKyAxfWA7XG4gICAgY29uc3Qgc3RvcmVkQ29uZmlnOiBpbXBvcnQoJy4vdHlwZXMnKS5QbGF5ZXJDb25maWcgPSB7XG4gICAgICAuLi5jb25maWcsXG4gICAgICBuYW1lOiBjbGVhbk5hbWUsXG4gICAgfTtcblxuICAgIGNvbnN0IG5leHRTZXR0aW5nc1BsYXllcnMgPSBbLi4udGhpcy5zZXR0aW5ncy5wbGF5ZXJzLCBzdG9yZWRDb25maWddO1xuICAgIHRoaXMuc2V0dGluZ3MucGxheWVycyA9IG5leHRTZXR0aW5nc1BsYXllcnM7XG4gICAgdGhpcy5zZXR0aW5ncy5wbGF5ZXJDb3VudCA9IG5leHRTZXR0aW5nc1BsYXllcnMubGVuZ3RoO1xuXG4gICAgY29uc3QgbmV3UGxheWVyOiBQbGF5ZXJSdW50aW1lID0ge1xuICAgICAgaWQ6IHN0b3JlZENvbmZpZy5pZCxcbiAgICAgIG5hbWU6IGNsZWFuTmFtZSxcbiAgICAgIGNvbG9yOiBzdG9yZWRDb25maWcuY29sb3IsXG4gICAgICBhdmF0YXJQcmVzZXQ6IHN0b3JlZENvbmZpZy5hdmF0YXJQcmVzZXQsXG4gICAgICBhdmF0YXJEYXRhVXJsOiBzdG9yZWRDb25maWcuYXZhdGFyRGF0YVVybCxcbiAgICAgIGluZGV4OiBuZXdJbmRleCxcbiAgICAgIHBvc2l0aW9uOiBzdGFydFBvcyxcbiAgICAgIHBvaW50czogMCxcbiAgICAgIHRpbGVCb251c1BvaW50czogMCxcbiAgICAgIHJhbmtQb2ludHM6IDAsXG4gICAgICByYW5rOiBudWxsLFxuICAgICAgc2tpcE5leHRUdXJuOiBmYWxzZSxcbiAgICAgIGZpbmlzaGVkOiBmYWxzZSxcbiAgICAgIHR1cm5zVGFrZW46IDAsXG4gICAgICBpc0xhdGVKb2luZXI6IHRydWUsXG4gICAgfTtcblxuICAgIHRoaXMucGxheWVycy5wdXNoKG5ld1BsYXllcik7XG4gICAgdGhpcy5zY2VuZTNkLnN5bmNUb2tlbnModGhpcy5wbGF5ZXJzLCB0aGlzLmFjdGl2ZVBsYXllckluZGV4KTtcblxuICAgIGNvbnN0IGNhdGNoVXBDb3VudCA9IHRoaXMuZ2V0TWF4T3RoZXJUdXJucyhuZXdQbGF5ZXIuaW5kZXgpO1xuICAgIGNvbnN0IHBvc0Rlc2MgPVxuICAgICAgcG9zaXRpb25Nb2RlID09PSAnc3RhcnQnXG4gICAgICAgID8gJ1x1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOFx1NTczMFx1NzBCOVx1RkYwODBcdTMwREVcdTMwQjlcdTc2RUVcdUZGMDlcdTMwNEJcdTMwODlcdTUzQzJcdTYyMjZcdUZGMDEnXG4gICAgICAgIDogYCR7c3RhcnRQb3N9XHUzMERFXHUzMEI5XHU3NkVFXHVGRjA4JHtwb3NpdGlvbk1vZGUgPT09ICd0YWlsJyA/ICdcdTY3MDBcdTVGOENcdTVDM0UnIDogJ1x1NUU3M1x1NTc0N1x1NEY0RFx1N0Y2RSd9XHVGRjA5XHUzMDRCXHUzMDg5XHU1M0MyXHU2MjI2XHVGRjAxYDtcbiAgICBjb25zdCByb2xsRGVzYyA9XG4gICAgICB0aGlzLnNldHRpbmdzLmVxdWFsaXplSm9pblJvbGxzICYmIGNhdGNoVXBDb3VudCA+PSAyXG4gICAgICAgID8gYCBcdTgxRUFcdTUyMDZcdTMwNkVcdTc1NkFcdTMwNkJcdThGRkRcdTMwNDRcdTMwNjRcdTMwNERcdTUyMDZcdUZGMDhcdThBMDgke2NhdGNoVXBDb3VudH1cdTU2REVcdUZGMDlcdTYzMkZcdTMwOENcdTMwN0VcdTMwNTlcdUZGMDFgXG4gICAgICAgIDogJyc7XG5cbiAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgIHRpdGxlOiBgXHVEODNEXHVEQzRCICR7bmV3UGxheWVyLm5hbWV9IFx1MzA0Q1x1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1Rlx1RkYwMWAsXG4gICAgICBkZXNjOiBgJHtwb3NEZXNjfSR7cm9sbERlc2N9YCxcbiAgICAgIHRvbmU6ICdnb29kJyxcbiAgICB9O1xuXG4gICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgcmV0dXJuIG5ld1BsYXllcjtcbiAgfVxuXG4gIHN0YXJ0Q2F0Y2hVcEJ1cnN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudHVyblBoYXNlICE9PSAnd2FpdGluZ19yb2xsJykgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgaWYgKCFhY3RpdmUgfHwgYWN0aXZlLmZpbmlzaGVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuZ2V0UmVtYWluaW5nQ2F0Y2hVcFJvbGxzKGFjdGl2ZSkgPD0gMCAmJiAhdGhpcy5pc0JvbnVzUm9sbFBlbmRpbmcpIHJldHVybjtcbiAgICB0aGlzLmNhdGNoVXBCdXJzdEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5yb2xsRGljZSgpO1xuICB9XG5cbiAgcmVidWlsZEJvYXJkUHJldmlldygpOiB2b2lkIHtcbiAgICB0aGlzLnRpbGVzID0gdGhpcy5zY2VuZTNkLnJlYnVpbGRCb2FyZChcbiAgICAgIHRoaXMuc2V0dGluZ3MudGlsZUNvdW50LFxuICAgICAgdGhpcy5zZXR0aW5ncy50aWxlQXNzaWdubWVudHMsXG4gICAgICB0aGlzLmV2ZW50c0J5SWRcbiAgICApO1xuICB9XG5cbiAgc2V0U2NyZWVuKG5leHQ6IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9IG5leHQ7XG4gICAgaWYgKG5leHQgPT09ICdzZXR1cCcpIHtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRDYW1lcmFNb2RlKCdvdmVydmlldycpO1xuICAgIH0gZWxzZSBpZiAobmV4dCA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjZW5lM2Quc2V0Q2FtZXJhTW9kZSgnZm9sbG93Jyk7XG4gICAgfVxuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgZ2V0U2NyZWVuKCk6IEdhbWVTY3JlZW4ge1xuICAgIHJldHVybiB0aGlzLnNjcmVlbjtcbiAgfVxuXG4gIGdldFBsYXllcnMoKTogUGxheWVyUnVudGltZVtdIHtcbiAgICByZXR1cm4gdGhpcy5wbGF5ZXJzO1xuICB9XG5cbiAgZ2V0QWN0aXZlUGxheWVyKCk6IFBsYXllclJ1bnRpbWUgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5wbGF5ZXJzW3RoaXMuYWN0aXZlUGxheWVySW5kZXhdIHx8IG51bGw7XG4gIH1cblxuICBnZXRUdXJuUGhhc2UoKTogVHVyblBoYXNlIHtcbiAgICByZXR1cm4gdGhpcy50dXJuUGhhc2U7XG4gIH1cblxuICBnZXRUdXJuQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy50dXJuQ291bnQ7XG4gIH1cblxuICBnZXRGaW5pc2hlZENvdW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZmluaXNoZWRDb3VudDtcbiAgfVxuXG4gIGdldExhc3RSb2xsKCk6IG51bWJlciB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLmxhc3RSb2xsO1xuICB9XG5cbiAgZ2V0QmFubmVyKCk6IEJhbm5lclN0YXRlIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuYmFubmVyO1xuICB9XG5cbiAgZ2V0QXV0b1JvbGxNb2RlKCk6ICdvZmYnIHwgJ25vcm1hbCcgfCAnZmFzdCcge1xuICAgIHJldHVybiB0aGlzLmF1dG9Sb2xsTW9kZTtcbiAgfVxuXG4gIGN5Y2xlQXV0b1JvbGxNb2RlKCk6ICdvZmYnIHwgJ25vcm1hbCcgfCAnZmFzdCcge1xuICAgIGlmICh0aGlzLmF1dG9Sb2xsTW9kZSA9PT0gJ29mZicpIHRoaXMuYXV0b1JvbGxNb2RlID0gJ25vcm1hbCc7XG4gICAgZWxzZSBpZiAodGhpcy5hdXRvUm9sbE1vZGUgPT09ICdub3JtYWwnKSB0aGlzLmF1dG9Sb2xsTW9kZSA9ICdmYXN0JztcbiAgICBlbHNlIHRoaXMuYXV0b1JvbGxNb2RlID0gJ29mZic7XG4gICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXV0b1JvbGxNb2RlO1xuICB9XG5cbiAgc3RhcnRNYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlYnVpbGRCb2FyZFByZXZpZXcoKTtcbiAgICB0aGlzLnJlc2V0TWF0Y2godHJ1ZSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY2VuZTNkLnNldENhbWVyYU1vZGUoJ2ZvbGxvdycpO1xuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgcmVzZXRNYXRjaChhbm5vdW5jZVR1cm46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWF4KDIsIE1hdGgubWluKDEwMCwgdGhpcy5zZXR0aW5ncy5wbGF5ZXJDb3VudCkpO1xuICAgIHRoaXMucGxheWVycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgY2ZnID0gdGhpcy5zZXR0aW5ncy5wbGF5ZXJzW2ldO1xuICAgICAgdGhpcy5wbGF5ZXJzLnB1c2goe1xuICAgICAgICBpZDogY2ZnLmlkLFxuICAgICAgICBuYW1lOiBjZmcubmFtZS50cmltKCkgfHwgYFx1MzBEN1x1MzBFQ1x1MzBBNFx1MzBFNFx1MzBGQyR7aSArIDF9YCxcbiAgICAgICAgY29sb3I6IGNmZy5jb2xvcixcbiAgICAgICAgYXZhdGFyUHJlc2V0OiBjZmcuYXZhdGFyUHJlc2V0LFxuICAgICAgICBhdmF0YXJEYXRhVXJsOiBjZmcuYXZhdGFyRGF0YVVybCxcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIHBvc2l0aW9uOiAwLFxuICAgICAgICBwb2ludHM6IDAsXG4gICAgICAgIHRpbGVCb251c1BvaW50czogMCxcbiAgICAgICAgcmFua1BvaW50czogMCxcbiAgICAgICAgcmFuazogbnVsbCxcbiAgICAgICAgc2tpcE5leHRUdXJuOiBmYWxzZSxcbiAgICAgICAgZmluaXNoZWQ6IGZhbHNlLFxuICAgICAgICB0dXJuc1Rha2VuOiAwLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlUGxheWVySW5kZXggPSAwO1xuICAgIHRoaXMuZmluaXNoZWRDb3VudCA9IDA7XG4gICAgdGhpcy50dXJuQ291bnQgPSAxO1xuICAgIHRoaXMudHVyblBoYXNlID0gJ3dhaXRpbmdfcm9sbCc7XG4gICAgdGhpcy5sYXN0Um9sbCA9IG51bGw7XG4gICAgdGhpcy5wZW5kaW5nUm9sbCA9IG51bGw7XG4gICAgdGhpcy5waGFzZVRpbWVyID0gMDtcbiAgICB0aGlzLmhvcFNlcSA9IG51bGw7XG4gICAgdGhpcy5jaGFpbkV2ZW50RGVwdGggPSAwO1xuICAgIHRoaXMuaXNCb251c1JvbGxQZW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy5jYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmJhbm5lciA9IGFubm91bmNlVHVyblxuICAgICAgPyB7XG4gICAgICAgICAgdGl0bGU6IGAke3RoaXMucGxheWVyc1swXS5uYW1lfSBcdTMwNkVcdTMwQkZcdTMwRkNcdTMwRjNcdUZGMDFgLFxuICAgICAgICAgIGRlc2M6ICdcdTMwQjVcdTMwQTRcdTMwQjNcdTMwRURcdTMwOTJcdTYzMkZcdTMwNjNcdTMwNjZcdTUxRkFcdTc2N0FcdTMwNTdcdTMwODhcdTMwNDZcdUZGMDEnLFxuICAgICAgICAgIHRvbmU6ICduZXV0cmFsJyxcbiAgICAgICAgfVxuICAgICAgOiBudWxsO1xuXG4gICAgdGhpcy5zY2VuZTNkLnVwZGF0ZURpY2VBbmltYXRpb24oZmFsc2UsIDAsIDEsIDApO1xuICAgIHRoaXMuc2NlbmUzZC5zeW5jVG9rZW5zKHRoaXMucGxheWVycywgdGhpcy5hY3RpdmVQbGF5ZXJJbmRleCk7XG4gIH1cblxuICByb2xsRGljZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnR1cm5QaGFzZSAhPT0gJ3dhaXRpbmdfcm9sbCcpIHJldHVybjtcbiAgICBjb25zdCBwbGF5ZXIgPSB0aGlzLmdldEFjdGl2ZVBsYXllcigpO1xuICAgIGlmICghcGxheWVyIHx8IHBsYXllci5maW5pc2hlZCkgcmV0dXJuO1xuXG4gICAgdGhpcy5jaGFpbkV2ZW50RGVwdGggPSAwO1xuICAgIHRoaXMucGVuZGluZ1JvbGwgPSAxICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogNik7XG4gICAgdGhpcy5sYXN0Um9sbCA9IG51bGw7XG4gICAgdGhpcy5kaWNlQW5jaG9yVGlsZSA9IHBsYXllci5wb3NpdGlvbjtcbiAgICB0aGlzLnR1cm5QaGFzZSA9ICdyb2xsaW5nX2RpY2UnO1xuICAgIHRoaXMucGhhc2VUaW1lciA9IDA7XG4gICAgaWYgKCF0aGlzLmlzQm9udXNSb2xsUGVuZGluZykge1xuICAgICAgcGxheWVyLnR1cm5zVGFrZW4gKz0gMTtcbiAgICB9XG4gICAgdGhpcy5pc0JvbnVzUm9sbFBlbmRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgIHRpdGxlOiBgJHtwbGF5ZXIubmFtZX0gXHUzMDRDXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHUzMDkyXHU2MzJGXHUzMDYzXHUzMDVGXHVGRjAxYCxcbiAgICAgIGRlc2M6ICdcdTkwNEJcdTU0N0RcdTMwNkVcdTc2RUVcdTMwNkZcdTIwMjZcdUZGMUYnLFxuICAgICAgdG9uZTogJ25ldXRyYWwnLFxuICAgIH07XG4gICAgYXVkaW8ucGxheSgnZGljZScpO1xuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgZmluaXNoRWFybHlBbmRTaG93UmVzdWx0cygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuaG9wU2VxID0gbnVsbDtcbiAgICB0aGlzLnBlbmRpbmdSb2xsID0gbnVsbDtcbiAgICB0aGlzLmNhdGNoVXBCdXJzdEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuaXNCb251c1JvbGxQZW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZTNkLnVwZGF0ZURpY2VBbmltYXRpb24oZmFsc2UsIDAsIDEsIDApO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgfVxuXG4gIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICB9XG5cbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZpeGVkRHQgPSAxIC8gNjA7XG4gICAgbGV0IHJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHdoaWxlIChyZW1haW5pbmcgPiAwLjAwMDEpIHtcbiAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZml4ZWREdCwgcmVtYWluaW5nKTtcbiAgICAgIHRoaXMuc3RlcChkdCwgdHJ1ZSk7XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlU2NlbmVDYW1lcmEoMC4wMTYpO1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyLCBoZWFkbGVzc1NpbSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBjb25zdCBiYXNlTXVsID0gdGhpcy5hdXRvUm9sbE1vZGUgPT09ICdmYXN0JyA/IDIuNiA6IDEuMDtcbiAgICBjb25zdCBzcGVlZE11bCA9IHRoaXMuY2F0Y2hVcEJ1cnN0QWN0aXZlID8gTWF0aC5tYXgoYmFzZU11bCwgMi4yKSA6IGJhc2VNdWw7XG4gICAgY29uc3Qgc2R0ID0gZHQgKiBzcGVlZE11bDtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy50dXJuUGhhc2UgPT09ICd3YWl0aW5nX3JvbGwnKSB7XG4gICAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgICAgIGlmICh0aGlzLmNhdGNoVXBCdXJzdEFjdGl2ZSkge1xuICAgICAgICAgIGlmIChhY3RpdmUgJiYgIWFjdGl2ZS5maW5pc2hlZCAmJiAodGhpcy5nZXRSZW1haW5pbmdDYXRjaFVwUm9sbHMoYWN0aXZlKSA+IDAgfHwgdGhpcy5pc0JvbnVzUm9sbFBlbmRpbmcpKSB7XG4gICAgICAgICAgICB0aGlzLnBoYXNlVGltZXIgKz0gc2R0O1xuICAgICAgICAgICAgaWYgKHRoaXMucGhhc2VUaW1lciA+PSAwLjE0KSB7XG4gICAgICAgICAgICAgIHRoaXMucm9sbERpY2UoKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5jYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5hdXRvUm9sbE1vZGUgIT09ICdvZmYnKSB7XG4gICAgICAgICAgdGhpcy5waGFzZVRpbWVyICs9IHNkdDtcbiAgICAgICAgICBjb25zdCB3YWl0TGltaXQgPSB0aGlzLmF1dG9Sb2xsTW9kZSA9PT0gJ2Zhc3QnID8gMC4xNCA6IDAuNDU7XG4gICAgICAgICAgaWYgKHRoaXMucGhhc2VUaW1lciA+PSB3YWl0TGltaXQpIHtcbiAgICAgICAgICAgIHRoaXMucm9sbERpY2UoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXJuUGhhc2UgPT09ICdyb2xsaW5nX2RpY2UnKSB7XG4gICAgICAgIGNvbnN0IGRpY2VEdXIgPSAwLjc4O1xuICAgICAgICB0aGlzLnBoYXNlVGltZXIgKz0gc2R0O1xuICAgICAgICBjb25zdCBwcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMucGhhc2VUaW1lciAvIGRpY2VEdXIpO1xuICAgICAgICB0aGlzLnNjZW5lM2QudXBkYXRlRGljZUFuaW1hdGlvbih0cnVlLCBwcm9ncmVzcywgdGhpcy5wZW5kaW5nUm9sbCB8fCAxLCB0aGlzLmRpY2VBbmNob3JUaWxlKTtcblxuICAgICAgICBpZiAodGhpcy5waGFzZVRpbWVyID49IGRpY2VEdXIpIHtcbiAgICAgICAgICBjb25zdCBmaW5hbFJvbGwgPSB0aGlzLnBlbmRpbmdSb2xsIHx8IDE7XG4gICAgICAgICAgdGhpcy5sYXN0Um9sbCA9IGZpbmFsUm9sbDtcbiAgICAgICAgICB0aGlzLnBlbmRpbmdSb2xsID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnNjZW5lM2QudXBkYXRlRGljZUFuaW1hdGlvbih0cnVlLCAxLCBmaW5hbFJvbGwsIHRoaXMuZGljZUFuY2hvclRpbGUpO1xuICAgICAgICAgIHRoaXMuYmVnaW5EaWNlTW92ZW1lbnQoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1cm5QaGFzZSA9PT0gJ21vdmluZycgJiYgdGhpcy5ob3BTZXEpIHtcbiAgICAgICAgdGhpcy5ob3BTZXEuc3RlcEVsYXBzZWQgKz0gc2R0O1xuICAgICAgICBpZiAodGhpcy5ob3BTZXEuc3RlcEVsYXBzZWQgPj0gdGhpcy5ob3BTZXEuc3RlcER1cmF0aW9uKSB7XG4gICAgICAgICAgY29uc3QgbGFuZGVkSWR4ID0gdGhpcy5ob3BTZXEuc3RlcHNbdGhpcy5ob3BTZXEuY3VycmVudFN0ZXBJZHhdO1xuICAgICAgICAgIGNvbnN0IHAgPSB0aGlzLmdldEFjdGl2ZVBsYXllcigpO1xuICAgICAgICAgIGlmIChwKSB7XG4gICAgICAgICAgICBwLnBvc2l0aW9uID0gbGFuZGVkSWR4O1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoIWhlYWRsZXNzU2ltKSB7XG4gICAgICAgICAgICBhdWRpby5wbGF5KCdob3AnKTtcbiAgICAgICAgICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmhvcFNlcS5jdXJyZW50U3RlcElkeCArPSAxO1xuICAgICAgICAgIHRoaXMuaG9wU2VxLnN0ZXBFbGFwc2VkID0gMDtcblxuICAgICAgICAgIGlmICh0aGlzLmhvcFNlcS5jdXJyZW50U3RlcElkeCA+PSB0aGlzLmhvcFNlcS5zdGVwcy5sZW5ndGgpIHtcbiAgICAgICAgICAgIGNvbnN0IGRvbmUgPSB0aGlzLmhvcFNlcS5vbkNvbXBsZXRlO1xuICAgICAgICAgICAgdGhpcy5ob3BTZXEgPSBudWxsO1xuICAgICAgICAgICAgdGhpcy5zY2VuZTNkLnN5bmNUb2tlbnModGhpcy5wbGF5ZXJzLCB0aGlzLmFjdGl2ZVBsYXllckluZGV4KTtcbiAgICAgICAgICAgIGRvbmUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAodGhpcy5ob3BTZXEpIHtcbiAgICAgICAgICB0aGlzLnN5bmNIb3BwaW5nVmlzdWFsKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXJuUGhhc2UgPT09ICdldmVudF9wb3B1cCcpIHtcbiAgICAgICAgdGhpcy5waGFzZVRpbWVyICs9IHNkdDtcbiAgICAgICAgaWYgKHRoaXMucGhhc2VUaW1lciA+PSAxLjE1KSB7XG4gICAgICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0VHVybihmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXJuUGhhc2UgPT09ICdnb2FsX2NlbGVicmF0aW9uJykge1xuICAgICAgICB0aGlzLnBoYXNlVGltZXIgKz0gc2R0O1xuICAgICAgICBpZiAodGhpcy5waGFzZVRpbWVyID49IDEuNDUpIHtcbiAgICAgICAgICBpZiAodGhpcy5maW5pc2hlZENvdW50ID49IHRoaXMucGxheWVycy5sZW5ndGgpIHtcbiAgICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRUdXJuKGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIWhlYWRsZXNzU2ltKSB7XG4gICAgICB0aGlzLnVwZGF0ZVNjZW5lQ2FtZXJhKGR0KTtcbiAgICB9XG4gIH1cblxuICBnZXRDYW1lcmFGb2N1c1RhcmdldCgpOiBUSFJFRS5WZWN0b3IzIHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuaG9wU2VxKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5nZXRBY3RpdmVQbGF5ZXIoKTtcbiAgICAgIGNvbnN0IHByZXZJZHggPVxuICAgICAgICB0aGlzLmhvcFNlcS5jdXJyZW50U3RlcElkeCA9PT0gMFxuICAgICAgICAgID8gcD8ucG9zaXRpb24gPz8gMFxuICAgICAgICAgIDogdGhpcy5ob3BTZXEuc3RlcHNbdGhpcy5ob3BTZXEuY3VycmVudFN0ZXBJZHggLSAxXTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmhvcFNlcS5zdGVwc1t0aGlzLmhvcFNlcS5jdXJyZW50U3RlcElkeF07XG4gICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgdGhpcy5ob3BTZXEuc3RlcEVsYXBzZWQgLyB0aGlzLmhvcFNlcS5zdGVwRHVyYXRpb24pO1xuICAgICAgY29uc3QgYSA9IHRoaXMuc2NlbmUzZC5nZXRUaWxlV29ybGRQb3NpdGlvbihwcmV2SWR4KTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLnNjZW5lM2QuZ2V0VGlsZVdvcmxkUG9zaXRpb24obmV4dElkeCk7XG4gICAgICByZXR1cm4gYS5sZXJwKGIsIHQpO1xuICAgIH1cbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmdldEFjdGl2ZVBsYXllcigpO1xuICAgIGlmICghYWN0aXZlKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4gdGhpcy5zY2VuZTNkLmdldFRpbGVXb3JsZFBvc2l0aW9uKGFjdGl2ZS5wb3NpdGlvbik7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNjZW5lQ2FtZXJhKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlT3JiaXQgPSB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBmb2N1cyA9IHRoaXMuZ2V0Q2FtZXJhRm9jdXNUYXJnZXQoKTtcbiAgICB0aGlzLnNjZW5lM2QudXBkYXRlQ2FtZXJhQW5kRWZmZWN0cyhkdCwgZm9jdXMsIGlzVGl0bGVPcmJpdCk7XG4gIH1cblxuICBwcml2YXRlIGJlZ2luRGljZU1vdmVtZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXllciA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgY29uc3Qgcm9sbCA9IHRoaXMubGFzdFJvbGwgfHwgMTtcbiAgICBpZiAoIXBsYXllcikgcmV0dXJuO1xuXG4gICAgY29uc3QgZ29hbElkeCA9IHRoaXMuc2V0dGluZ3MudGlsZUNvdW50O1xuICAgIGNvbnN0IHN0ZXBzOiBudW1iZXJbXSA9IFtdO1xuICAgIGxldCBib3VuY2VkID0gZmFsc2U7XG5cbiAgICBpZiAocGxheWVyLnBvc2l0aW9uICsgcm9sbCA8PSBnb2FsSWR4KSB7XG4gICAgICBmb3IgKGxldCBzID0gcGxheWVyLnBvc2l0aW9uICsgMTsgcyA8PSBwbGF5ZXIucG9zaXRpb24gKyByb2xsOyBzKyspIHtcbiAgICAgICAgc3RlcHMucHVzaChzKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKCF0aGlzLnNldHRpbmdzLmV4YWN0R29hbCkge1xuICAgICAgZm9yIChsZXQgcyA9IHBsYXllci5wb3NpdGlvbiArIDE7IHMgPD0gZ29hbElkeDsgcysrKSB7XG4gICAgICAgIHN0ZXBzLnB1c2gocyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEV4YWN0IEdvYWwgT04gLT4gaG9wIHVwIHRvIEdvYWwsIHRoZW4gYm91bmNlIGJhY2sgdGhlIG92ZXJzaG9vdCFcbiAgICAgIGJvdW5jZWQgPSB0cnVlO1xuICAgICAgZm9yIChsZXQgcyA9IHBsYXllci5wb3NpdGlvbiArIDE7IHMgPD0gZ29hbElkeDsgcysrKSB7XG4gICAgICAgIHN0ZXBzLnB1c2gocyk7XG4gICAgICB9XG4gICAgICBjb25zdCBvdmVyc2hvb3QgPSBwbGF5ZXIucG9zaXRpb24gKyByb2xsIC0gZ29hbElkeDtcbiAgICAgIGZvciAobGV0IGIgPSAxOyBiIDw9IG92ZXJzaG9vdDsgYisrKSB7XG4gICAgICAgIHN0ZXBzLnB1c2goTWF0aC5tYXgoMCwgZ29hbElkeCAtIGIpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgIHRpdGxlOiBgXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHUzMDZFXHU3NkVFXHVGRjFBJHtyb2xsfWAsXG4gICAgICBkZXNjOiBib3VuY2VkXG4gICAgICAgID8gYFx1MzBENFx1MzBDM1x1MzBCRlx1MzBFQVx1MzA1OFx1MzA4M1x1MzA2QVx1MzA0NFx1RkYwMVx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA2N1x1OERGM1x1MzA2RFx1OEZENFx1MzA2M1x1MzA2NiAke3N0ZXBzW3N0ZXBzLmxlbmd0aCAtIDFdfVx1MzBERVx1MzBCOVx1NzZFRVx1MzA3OGBcbiAgICAgICAgOiBgJHtyb2xsfVx1MzBERVx1MzBCOVx1OTAzMlx1MzA4MFx1RkYwMWAsXG4gICAgICB0b25lOiBib3VuY2VkID8gJ2JhZCcgOiAnbmV1dHJhbCcsXG4gICAgfTtcbiAgICBpZiAoYm91bmNlZCkgYXVkaW8ucGxheSgnYm91bmNlJyk7XG5cbiAgICB0aGlzLnR1cm5QaGFzZSA9ICdtb3ZpbmcnO1xuICAgIHRoaXMuaG9wU2VxID0ge1xuICAgICAgc3RlcHMsXG4gICAgICBjdXJyZW50U3RlcElkeDogMCxcbiAgICAgIHN0ZXBFbGFwc2VkOiAwLFxuICAgICAgc3RlcER1cmF0aW9uOiAwLjIyLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5yZXNvbHZlTGFuZGVkVGlsZSgpLFxuICAgIH07XG4gICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIb3BwaW5nVmlzdWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXllciA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgaWYgKCFwbGF5ZXIgfHwgIXRoaXMuaG9wU2VxKSByZXR1cm47XG4gICAgY29uc3QgcHJldklkeCA9XG4gICAgICB0aGlzLmhvcFNlcS5jdXJyZW50U3RlcElkeCA9PT0gMFxuICAgICAgICA/IHBsYXllci5wb3NpdGlvblxuICAgICAgICA6IHRoaXMuaG9wU2VxLnN0ZXBzW3RoaXMuaG9wU2VxLmN1cnJlbnRTdGVwSWR4IC0gMV07XG4gICAgY29uc3QgbmV4dElkeCA9IHRoaXMuaG9wU2VxLnN0ZXBzW3RoaXMuaG9wU2VxLmN1cnJlbnRTdGVwSWR4XTtcbiAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgdGhpcy5ob3BTZXEuc3RlcEVsYXBzZWQgLyB0aGlzLmhvcFNlcS5zdGVwRHVyYXRpb24pO1xuXG4gICAgY29uc3QgYSA9IHRoaXMudGlsZXNbcHJldklkeF0gfHwgdGhpcy50aWxlc1swXTtcbiAgICBjb25zdCBiID0gdGhpcy50aWxlc1tuZXh0SWR4XSB8fCB0aGlzLnRpbGVzWzBdO1xuICAgIGNvbnN0IHggPSBUSFJFRS5NYXRoVXRpbHMubGVycChhLngsIGIueCwgdCk7XG4gICAgY29uc3QgeiA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKGEueiwgYi56LCB0KTtcbiAgICBjb25zdCBiYXNlWSA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKGEueSwgYi55LCB0KSArIDAuMTE7XG4gICAgY29uc3QgYXJjWSA9IE1hdGguc2luKHQgKiBNYXRoLlBJKSAqIDAuOTI7XG5cbiAgICB0aGlzLnNjZW5lM2Quc3luY1Rva2Vucyh0aGlzLnBsYXllcnMsIHRoaXMuYWN0aXZlUGxheWVySW5kZXgsIHtcbiAgICAgIHBsYXllckluZGV4OiBwbGF5ZXIuaW5kZXgsXG4gICAgICB4LFxuICAgICAgeTogYmFzZVkgKyBhcmNZLFxuICAgICAgeixcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzb2x2ZUxhbmRlZFRpbGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZTNkLnVwZGF0ZURpY2VBbmltYXRpb24oZmFsc2UsIDAsIDEsIDApO1xuICAgIGNvbnN0IHBsYXllciA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgaWYgKCFwbGF5ZXIpIHJldHVybjtcblxuICAgIGNvbnN0IGdvYWxJZHggPSB0aGlzLnNldHRpbmdzLnRpbGVDb3VudDtcbiAgICBpZiAocGxheWVyLnBvc2l0aW9uID49IGdvYWxJZHgpIHtcbiAgICAgIHRoaXMuaGFuZGxlR29hbFJlYWNoZWQocGxheWVyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0aWxlID0gdGhpcy50aWxlc1twbGF5ZXIucG9zaXRpb25dO1xuICAgIGNvbnN0IGV2ID0gdGhpcy5ldmVudHNCeUlkLmdldCh0aWxlPy5ldmVudElkIHx8ICdub3JtYWwnKSB8fCB0aGlzLmV2ZW50c0J5SWQuZ2V0KCdub3JtYWwnKSE7XG5cbiAgICBpZiAoZXYuZWZmZWN0VHlwZSA9PT0gJ25vcm1hbCcpIHtcbiAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dFR1cm4oZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFByZXZlbnQgaW5maW5pdGUgcGluZy1wb25nIGZyb20gY2hhaW5lZCBtb3ZlIGV2ZW50c1xuICAgIGlmIChcbiAgICAgIHRoaXMuY2hhaW5FdmVudERlcHRoID49IDIgJiZcbiAgICAgIChldi5lZmZlY3RUeXBlID09PSAnbW92ZV9mb3J3YXJkJyB8fCBldi5lZmZlY3RUeXBlID09PSAnbW92ZV9iYWNrJyB8fCBldi5lZmZlY3RUeXBlID09PSAnYmFja190b19zdGFydCcpXG4gICAgKSB7XG4gICAgICB0aGlzLmFkdmFuY2VUb05leHRUdXJuKGZhbHNlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZXYuZWZmZWN0VHlwZSA9PT0gJ21vdmVfZm9yd2FyZCcpIHtcbiAgICAgIHRoaXMuY2hhaW5FdmVudERlcHRoICs9IDE7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnNldHRpbmdzLmV4YWN0R29hbFxuICAgICAgICA/IHBsYXllci5wb3NpdGlvbiArIGV2LnZhbHVlIDw9IGdvYWxJZHhcbiAgICAgICAgICA/IHBsYXllci5wb3NpdGlvbiArIGV2LnZhbHVlXG4gICAgICAgICAgOiBNYXRoLm1heCgwLCBnb2FsSWR4IC0gKHBsYXllci5wb3NpdGlvbiArIGV2LnZhbHVlIC0gZ29hbElkeCkpXG4gICAgICAgIDogTWF0aC5taW4oZ29hbElkeCwgcGxheWVyLnBvc2l0aW9uICsgZXYudmFsdWUpO1xuXG4gICAgICBjb25zdCBzdGVwczogbnVtYmVyW10gPSBbXTtcbiAgICAgIGlmICh0YXJnZXQgPj0gcGxheWVyLnBvc2l0aW9uKSB7XG4gICAgICAgIGZvciAobGV0IHMgPSBwbGF5ZXIucG9zaXRpb24gKyAxOyBzIDw9IHRhcmdldDsgcysrKSBzdGVwcy5wdXNoKHMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZm9yIChsZXQgcyA9IHBsYXllci5wb3NpdGlvbiArIDE7IHMgPD0gZ29hbElkeDsgcysrKSBzdGVwcy5wdXNoKHMpO1xuICAgICAgICBmb3IgKGxldCBzID0gZ29hbElkeCAtIDE7IHMgPj0gdGFyZ2V0OyBzLS0pIHN0ZXBzLnB1c2gocyk7XG4gICAgICB9XG4gICAgICBhdWRpby5wbGF5KCdnb29kJyk7XG4gICAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgICAgdGl0bGU6IGV2Lm5hbWUsXG4gICAgICAgIGRlc2M6IGV2LmRlc2NyaXB0aW9uIHx8IGAke2V2LnZhbHVlfVx1MzBERVx1MzBCOVx1OTAzMlx1MzA4MFx1RkYwMWAsXG4gICAgICAgIHRvbmU6ICdnb29kJyxcbiAgICAgIH07XG4gICAgICBpZiAoc3RlcHMubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnR1cm5QaGFzZSA9ICdtb3ZpbmcnO1xuICAgICAgICB0aGlzLmhvcFNlcSA9IHtcbiAgICAgICAgICBzdGVwcyxcbiAgICAgICAgICBjdXJyZW50U3RlcElkeDogMCxcbiAgICAgICAgICBzdGVwRWxhcHNlZDogMCxcbiAgICAgICAgICBzdGVwRHVyYXRpb246IDAuMTksXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5yZXNvbHZlTGFuZGVkVGlsZSgpLFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50dXJuUGhhc2UgPSAnZXZlbnRfcG9wdXAnO1xuICAgICAgICB0aGlzLnBoYXNlVGltZXIgPSAwO1xuICAgICAgfVxuICAgICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGV2LmVmZmVjdFR5cGUgPT09ICdtb3ZlX2JhY2snKSB7XG4gICAgICB0aGlzLmNoYWluRXZlbnREZXB0aCArPSAxO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gTWF0aC5tYXgoMCwgcGxheWVyLnBvc2l0aW9uIC0gZXYudmFsdWUpO1xuICAgICAgY29uc3Qgc3RlcHM6IG51bWJlcltdID0gW107XG4gICAgICBmb3IgKGxldCBzID0gcGxheWVyLnBvc2l0aW9uIC0gMTsgcyA+PSB0YXJnZXQ7IHMtLSkgc3RlcHMucHVzaChzKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2JhZCcpO1xuICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgIHRpdGxlOiBldi5uYW1lLFxuICAgICAgICBkZXNjOiBldi5kZXNjcmlwdGlvbiB8fCBgJHtldi52YWx1ZX1cdTMwREVcdTMwQjlcdTYyM0JcdTMwOEJcdTIwMjZgLFxuICAgICAgICB0b25lOiAnYmFkJyxcbiAgICAgIH07XG4gICAgICBpZiAoc3RlcHMubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnR1cm5QaGFzZSA9ICdtb3ZpbmcnO1xuICAgICAgICB0aGlzLmhvcFNlcSA9IHtcbiAgICAgICAgICBzdGVwcyxcbiAgICAgICAgICBjdXJyZW50U3RlcElkeDogMCxcbiAgICAgICAgICBzdGVwRWxhcHNlZDogMCxcbiAgICAgICAgICBzdGVwRHVyYXRpb246IDAuMTksXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5yZXNvbHZlTGFuZGVkVGlsZSgpLFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50dXJuUGhhc2UgPSAnZXZlbnRfcG9wdXAnO1xuICAgICAgICB0aGlzLnBoYXNlVGltZXIgPSAwO1xuICAgICAgfVxuICAgICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGV2LmVmZmVjdFR5cGUgPT09ICdiYWNrX3RvX3N0YXJ0Jykge1xuICAgICAgdGhpcy5jaGFpbkV2ZW50RGVwdGggKz0gMTtcbiAgICAgIGNvbnN0IHN0ZXBzOiBudW1iZXJbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgcyA9IHBsYXllci5wb3NpdGlvbiAtIDE7IHMgPj0gMDsgcy0tKSBzdGVwcy5wdXNoKHMpO1xuICAgICAgYXVkaW8ucGxheSgnYmFkJyk7XG4gICAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgICAgdGl0bGU6IGV2Lm5hbWUsXG4gICAgICAgIGRlc2M6IGV2LmRlc2NyaXB0aW9uIHx8ICdcdTMwQjlcdTMwQkZcdTMwRkNcdTMwQzhcdTU3MzBcdTcwQjlcdTMwNzhcdTYyM0JcdTMwNTVcdTMwOENcdTMwOEJcdUZGMDEnLFxuICAgICAgICB0b25lOiAnYmFkJyxcbiAgICAgIH07XG4gICAgICBpZiAoc3RlcHMubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnR1cm5QaGFzZSA9ICdtb3ZpbmcnO1xuICAgICAgICB0aGlzLmhvcFNlcSA9IHtcbiAgICAgICAgICBzdGVwcyxcbiAgICAgICAgICBjdXJyZW50U3RlcElkeDogMCxcbiAgICAgICAgICBzdGVwRWxhcHNlZDogMCxcbiAgICAgICAgICBzdGVwRHVyYXRpb246IE1hdGgubWF4KDAuMDgsIE1hdGgubWluKDAuMTYsIDEuNCAvIHN0ZXBzLmxlbmd0aCkpLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMudHVyblBoYXNlID0gJ2V2ZW50X3BvcHVwJztcbiAgICAgICAgICAgIHRoaXMucGhhc2VUaW1lciA9IDA7XG4gICAgICAgICAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50dXJuUGhhc2UgPSAnZXZlbnRfcG9wdXAnO1xuICAgICAgICB0aGlzLnBoYXNlVGltZXIgPSAwO1xuICAgICAgfVxuICAgICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGV2LmVmZmVjdFR5cGUgPT09ICdza2lwX3R1cm4nKSB7XG4gICAgICBwbGF5ZXIuc2tpcE5leHRUdXJuID0gdHJ1ZTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2JhZCcpO1xuICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgIHRpdGxlOiBldi5uYW1lLFxuICAgICAgICBkZXNjOiBldi5kZXNjcmlwdGlvbiB8fCAnXHU2QjIxXHUzMDZFXHUzMEJGXHUzMEZDXHUzMEYzXHUzMDZGMVx1NTZERVx1NEYxMVx1MzA3Rlx1RkYwMScsXG4gICAgICAgIHRvbmU6ICdiYWQnLFxuICAgICAgfTtcbiAgICAgIHRoaXMudHVyblBoYXNlID0gJ2V2ZW50X3BvcHVwJztcbiAgICAgIHRoaXMucGhhc2VUaW1lciA9IDA7XG4gICAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZXYuZWZmZWN0VHlwZSA9PT0gJ3JvbGxfYWdhaW4nKSB7XG4gICAgICB0aGlzLmlzQm9udXNSb2xsUGVuZGluZyA9IHRydWU7XG4gICAgICBhdWRpby5wbGF5KCdnb29kJyk7XG4gICAgICBjb25zdCByZW0gPSB0aGlzLmdldFJlbWFpbmluZ0NhdGNoVXBSb2xscyhwbGF5ZXIpO1xuICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgIHRpdGxlOiBgXHVEODNDXHVERkIyICR7ZXYubmFtZX1gLFxuICAgICAgICBkZXNjOlxuICAgICAgICAgIHJlbSA+IDBcbiAgICAgICAgICAgID8gYCR7cGxheWVyLm5hbWV9IFx1MzA2Rlx1MzBEQ1x1MzBGQ1x1MzBDQVx1MzBCOVx1MzA2N1x1MzA4Mlx1MzA0NjFcdTU2REVcdTYzMkZcdTMwOENcdTMwOEJcdUZGMDFcdUZGMDhcdThGRkRcdTMwNDRcdTMwNjRcdTMwNERcdTZCOEIke3JlbX1cdTU2REVcdTMwODJcdTdEOTlcdTdEOUFcdUZGMDlgXG4gICAgICAgICAgICA6IGAke3BsYXllci5uYW1lfSBcdTMwNkZcdTdEOUFcdTMwNTFcdTMwNjZcdTMwODJcdTMwNDYxXHU1NkRFXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHUzMDkyXHU2MzJGXHUzMDhDXHUzMDhCXHVGRjAxYCxcbiAgICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgfTtcbiAgICAgIHRoaXMudHVyblBoYXNlID0gJ3dhaXRpbmdfcm9sbCc7XG4gICAgICB0aGlzLnBoYXNlVGltZXIgPSAwO1xuICAgICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGV2LmVmZmVjdFR5cGUgPT09ICdwb2ludHMnKSB7XG4gICAgICBwbGF5ZXIudGlsZUJvbnVzUG9pbnRzICs9IGV2LnZhbHVlO1xuICAgICAgcGxheWVyLnBvaW50cyA9IHBsYXllci5yYW5rUG9pbnRzICsgcGxheWVyLnRpbGVCb251c1BvaW50cztcbiAgICAgIGNvbnN0IGlzR29vZCA9IGV2LnZhbHVlID49IDA7XG4gICAgICBhdWRpby5wbGF5KGlzR29vZCA/ICdnb29kJyA6ICdiYWQnKTtcbiAgICAgIHRoaXMuYmFubmVyID0ge1xuICAgICAgICB0aXRsZTogZXYubmFtZSxcbiAgICAgICAgZGVzYzogYCR7cGxheWVyLm5hbWV9IFx1MzA2RVx1MzBERFx1MzBBNFx1MzBGM1x1MzBDOCAke2lzR29vZCA/ICcrJyA6ICcnfSR7ZXYudmFsdWV9IHB0XHVGRjAxYCxcbiAgICAgICAgdG9uZTogaXNHb29kID8gJ2dvb2QnIDogJ2JhZCcsXG4gICAgICB9O1xuICAgICAgdGhpcy50dXJuUGhhc2UgPSAnZXZlbnRfcG9wdXAnO1xuICAgICAgdGhpcy5waGFzZVRpbWVyID0gMDtcbiAgICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIGZsYXZvciAoY3VzdG9tIHRleHQtb25seSBldmVudClcbiAgICBhdWRpby5wbGF5KCdnb29kJyk7XG4gICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICB0aXRsZTogZXYubmFtZSxcbiAgICAgIGRlc2M6IGV2LmRlc2NyaXB0aW9uIHx8ICdcdTMwQTRcdTMwRDlcdTMwRjNcdTMwQzhcdTc2N0FcdTc1MUZcdUZGMDEnLFxuICAgICAgdG9uZTogJ25ldXRyYWwnLFxuICAgIH07XG4gICAgdGhpcy50dXJuUGhhc2UgPSAnZXZlbnRfcG9wdXAnO1xuICAgIHRoaXMucGhhc2VUaW1lciA9IDA7XG4gICAgdGhpcy5vblVpQ2hhbmdlKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUdvYWxSZWFjaGVkKHBsYXllcjogUGxheWVyUnVudGltZSk6IHZvaWQge1xuICAgIHBsYXllci5wb3NpdGlvbiA9IHRoaXMuc2V0dGluZ3MudGlsZUNvdW50O1xuICAgIHBsYXllci5maW5pc2hlZCA9IHRydWU7XG4gICAgdGhpcy5jYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmlzQm9udXNSb2xsUGVuZGluZyA9IGZhbHNlO1xuICAgIHRoaXMuZmluaXNoZWRDb3VudCArPSAxO1xuICAgIHBsYXllci5yYW5rID0gdGhpcy5maW5pc2hlZENvdW50O1xuXG4gICAgY29uc3QgdG90YWwgPSB0aGlzLnBsYXllcnMubGVuZ3RoO1xuICAgIGNvbnN0IGJhc2VQbGFjZW1lbnQgPSAodG90YWwgLSBwbGF5ZXIucmFuayArIDEpICogMTAwO1xuICAgIGNvbnN0IHBvZGl1bUJvbnVzID0gcGxheWVyLnJhbmsgPT09IDEgPyAyMDAgOiBwbGF5ZXIucmFuayA9PT0gMiA/IDEwMCA6IHBsYXllci5yYW5rID09PSAzID8gNTAgOiAwO1xuICAgIHBsYXllci5yYW5rUG9pbnRzID0gYmFzZVBsYWNlbWVudCArIHBvZGl1bUJvbnVzO1xuICAgIHBsYXllci5wb2ludHMgPSBwbGF5ZXIucmFua1BvaW50cyArIHBsYXllci50aWxlQm9udXNQb2ludHM7XG5cbiAgICBhdWRpby5wbGF5KCdnb2FsJyk7XG4gICAgdGhpcy5zY2VuZTNkLnNwYXduR29hbENvbmZldHRpKHRoaXMuc2V0dGluZ3MudGlsZUNvdW50KTtcbiAgICB0aGlzLnNjZW5lM2Quc3luY1Rva2Vucyh0aGlzLnBsYXllcnMsIHRoaXMuYWN0aXZlUGxheWVySW5kZXgpO1xuXG4gICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICB0aXRsZTogYFx1RDgzQ1x1REY4OSAke3BsYXllci5uYW1lfSBcdTMwNEMgJHtwbGF5ZXIucmFua31cdTRGNERcdTMwNjdcdTMwQjRcdTMwRkNcdTMwRUJcdUZGMDFgLFxuICAgICAgZGVzYzogYFx1OTgwNlx1NEY0RFx1MzBERFx1MzBBNFx1MzBGM1x1MzBDOCArJHtwbGF5ZXIucmFua1BvaW50c30gcHRcdUZGMDhcdTU0MDhcdThBMDggJHtwbGF5ZXIucG9pbnRzfSBwdFx1RkYwOWAsXG4gICAgICB0b25lOiAnZ29hbCcsXG4gICAgfTtcbiAgICB0aGlzLnR1cm5QaGFzZSA9ICdnb2FsX2NlbGVicmF0aW9uJztcbiAgICB0aGlzLnBoYXNlVGltZXIgPSAwO1xuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0VHVybihmcm9tU2tpcDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLmZpbmlzaGVkQ291bnQgPj0gdGhpcy5wbGF5ZXJzLmxlbmd0aCkge1xuICAgICAgdGhpcy5jYXRjaFVwQnVyc3RBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuaXNCb251c1JvbGxQZW5kaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmluQ2F0Y2hVcFR1cm4gPSBmYWxzZTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEtlZXAgY3VycmVudCBwbGF5ZXIgaWYgZXF1YWxpemVKb2luUm9sbHMgaXMgT04gYW5kIGxhdGUgam9pbmVyIHN0aWxsIG5lZWRzIGNhdGNoLXVwIHJvbGxzXG4gICAgY29uc3QgY3VycmVudCA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgaWYgKGN1cnJlbnQgJiYgIWN1cnJlbnQuZmluaXNoZWQgJiYgY3VycmVudC5pc0xhdGVKb2luZXIgJiYgdGhpcy5zZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscykge1xuICAgICAgY29uc3QgcmVtQ2F0Y2hVcCA9IE1hdGgubWF4KDAsIHRoaXMuZ2V0TWF4T3RoZXJUdXJucyhjdXJyZW50LmluZGV4KSAtIGN1cnJlbnQudHVybnNUYWtlbik7XG4gICAgICBpZiAocmVtQ2F0Y2hVcCA+IDApIHtcbiAgICAgICAgdGhpcy5pbkNhdGNoVXBUdXJuID0gdHJ1ZTtcbiAgICAgICAgdGhpcy50dXJuUGhhc2UgPSAnd2FpdGluZ19yb2xsJztcbiAgICAgICAgdGhpcy5waGFzZVRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgICAgdGl0bGU6IGBcdTI2QTEgXHU4RkZEXHUzMDQ0XHUzMDY0XHUzMDREXHUzMEVEXHUzMEZDXHUzMEVCXHVGRjA4XHUzMDQyXHUzMDY4ICR7cmVtQ2F0Y2hVcH0gXHU1NkRFXHVGRjA5YCxcbiAgICAgICAgICBkZXNjOiBgJHtjdXJyZW50Lm5hbWV9IFx1MzA2Rlx1NEVENlx1MzA2RVx1NTNDMlx1NTJBMFx1ODAwNVx1MzA2OFx1NTQwQ1x1MzA1OFx1NTZERVx1NjU3MFx1MzA2Qlx1MzA2QVx1MzA4Qlx1MzA3RVx1MzA2N1x1N0Q5QVx1MzA1MVx1MzA2Nlx1NjMyRlx1MzA4Q1x1MzA3RVx1MzA1OVx1RkYwMWAsXG4gICAgICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNjZW5lM2Quc3luY1Rva2Vucyh0aGlzLnBsYXllcnMsIHRoaXMuYWN0aXZlUGxheWVySW5kZXgpO1xuICAgICAgICB0aGlzLm9uVWlDaGFuZ2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY3VycmVudC5pc0xhdGVKb2luZXIgPSBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmNhdGNoVXBCdXJzdEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuaXNCb251c1JvbGxQZW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy5pbkNhdGNoVXBUdXJuID0gZmFsc2U7XG5cbiAgICBjb25zdCB0b3RhbCA9IHRoaXMucGxheWVycy5sZW5ndGg7XG4gICAgbGV0IG5leHRJZHggPSAodGhpcy5hY3RpdmVQbGF5ZXJJbmRleCArIDEpICUgdG90YWw7XG4gICAgbGV0IHNhZmV0eSA9IDA7XG5cbiAgICB3aGlsZSAoc2FmZXR5IDwgdG90YWwgKiAyKSB7XG4gICAgICBjb25zdCBjYW5kaWRhdGUgPSB0aGlzLnBsYXllcnNbbmV4dElkeF07XG4gICAgICBpZiAoIWNhbmRpZGF0ZS5maW5pc2hlZCkge1xuICAgICAgICBpZiAoY2FuZGlkYXRlLnNraXBOZXh0VHVybikge1xuICAgICAgICAgIGNhbmRpZGF0ZS5za2lwTmV4dFR1cm4gPSBmYWxzZTtcbiAgICAgICAgICAvLyBJZiBldmVyeW9uZSBlbHNlIGlzIGZpbmlzaGVkIG9yIG9ubHkgMSB1bmZpbmlzaGVkIHBsYXllciBleGlzdHMsIHNraXAgcmVzb2x2ZXMgaW1tZWRpYXRlbHlcbiAgICAgICAgICBjb25zdCB1bmZpbmlzaGVkQ291bnQgPSB0aGlzLnBsYXllcnMuZmlsdGVyKChwKSA9PiAhcC5maW5pc2hlZCkubGVuZ3RoO1xuICAgICAgICAgIGlmICh1bmZpbmlzaGVkQ291bnQgPiAxKSB7XG4gICAgICAgICAgICBjYW5kaWRhdGUudHVybnNUYWtlbiArPSAxO1xuICAgICAgICAgICAgdGhpcy5hY3RpdmVQbGF5ZXJJbmRleCA9IG5leHRJZHg7XG4gICAgICAgICAgICB0aGlzLnR1cm5Db3VudCArPSAxO1xuICAgICAgICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgICAgICAgIHRpdGxlOiBgJHtjYW5kaWRhdGUubmFtZX0gXHUzMDZGMVx1NTZERVx1NEYxMVx1MzA3Rlx1RkYwMWAsXG4gICAgICAgICAgICAgIGRlc2M6ICdcdTZCMjFcdTMwNkVcdTMwRDdcdTMwRUNcdTMwQTRcdTMwRTRcdTMwRkNcdTMwNzhcdTkwMzJcdTMwN0ZcdTMwN0VcdTMwNTlcdTMwMDInLFxuICAgICAgICAgICAgICB0b25lOiAnYmFkJyxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgICB0aGlzLnR1cm5QaGFzZSA9ICdldmVudF9wb3B1cCc7XG4gICAgICAgICAgICB0aGlzLnBoYXNlVGltZXIgPSAwLjI1O1xuICAgICAgICAgICAgdGhpcy5zY2VuZTNkLnN5bmNUb2tlbnModGhpcy5wbGF5ZXJzLCB0aGlzLmFjdGl2ZVBsYXllckluZGV4KTtcbiAgICAgICAgICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIG5leHRJZHggPSAobmV4dElkeCArIDEpICUgdG90YWw7XG4gICAgICBzYWZldHkgKz0gMTtcbiAgICB9XG5cbiAgICB0aGlzLmFjdGl2ZVBsYXllckluZGV4ID0gbmV4dElkeDtcbiAgICB0aGlzLnR1cm5Db3VudCArPSAxO1xuICAgIHRoaXMudHVyblBoYXNlID0gJ3dhaXRpbmdfcm9sbCc7XG4gICAgdGhpcy5waGFzZVRpbWVyID0gMDtcblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlUGxheWVyKCk7XG4gICAgaWYgKFxuICAgICAgYWN0aXZlICYmXG4gICAgICBhY3RpdmUuaXNMYXRlSm9pbmVyICYmXG4gICAgICB0aGlzLnNldHRpbmdzLmVxdWFsaXplSm9pblJvbGxzICYmXG4gICAgICB0aGlzLmdldE1heE90aGVyVHVybnMoYWN0aXZlLmluZGV4KSAtIGFjdGl2ZS50dXJuc1Rha2VuID49IDJcbiAgICApIHtcbiAgICAgIHRoaXMuaW5DYXRjaFVwVHVybiA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGFjdGl2ZSAmJiAhZnJvbVNraXApIHtcbiAgICAgIGNvbnN0IG5leHRDYXRjaFVwID0gdGhpcy5nZXRSZW1haW5pbmdDYXRjaFVwUm9sbHMoYWN0aXZlKTtcbiAgICAgIGlmIChuZXh0Q2F0Y2hVcCA+IDApIHtcbiAgICAgICAgdGhpcy5iYW5uZXIgPSB7XG4gICAgICAgICAgdGl0bGU6IGAke2FjdGl2ZS5uYW1lfSBcdTMwNkVcdTMwQkZcdTMwRkNcdTMwRjNcdUZGMDFcdUZGMDhcdThGRkRcdTMwNDRcdTMwNjRcdTMwNERcdTZCOEJcdTMwOEEgJHtuZXh0Q2F0Y2hVcH0gXHU1NkRFXHVGRjA5YCxcbiAgICAgICAgICBkZXNjOiBgXHU0RUQ2XHUzMDZFXHU1M0MyXHU1MkEwXHU4MDA1XHUzMDY4XHU1NDBDXHUzMDU4XHU1NkRFXHU2NTcwXHUzMDZCXHUzMDZBXHUzMDhCXHUzMDdFXHUzMDY3XHU5MDIzXHU3RDlBXHUzMDY3XHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHUzMDkyXHU2MzJGXHUzMDhDXHUzMDdFXHUzMDU5XHVGRjAxYCxcbiAgICAgICAgICB0b25lOiAnZ29vZCcsXG4gICAgICAgIH07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmJhbm5lciA9IHtcbiAgICAgICAgICB0aXRsZTogYCR7YWN0aXZlLm5hbWV9IFx1MzA2RVx1MzBCRlx1MzBGQ1x1MzBGM1x1RkYwMWAsXG4gICAgICAgICAgZGVzYzogYFx1NzNGRVx1NTcyOCAke2FjdGl2ZS5wb3NpdGlvbn0gLyAke3RoaXMuc2V0dGluZ3MudGlsZUNvdW50fSBcdTMwREVcdTMwQjlgLFxuICAgICAgICAgIHRvbmU6ICduZXV0cmFsJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lM2Quc3luY1Rva2Vucyh0aGlzLnBsYXllcnMsIHRoaXMuYWN0aXZlUGxheWVySW5kZXgpO1xuICAgIHRoaXMub25VaUNoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkRXZlbnRNYXAoKTogdm9pZCB7XG4gICAgdGhpcy5ldmVudHNCeUlkLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBldiBvZiB0aGlzLmV2ZW50cykge1xuICAgICAgdGhpcy5ldmVudHNCeUlkLnNldChldi5pZCwgZXYpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IGF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQge1xuICBQUkVTRVRfQVZBVEFSUyxcbiAgVE9LRU5fQ09MT1JTLFxuICBjcmVhdGVQbGF5ZXJDb25maWcsXG4gIGdlbmVyYXRlUmFuZG9tQXNzaWdubWVudHMsXG59IGZyb20gJy4vY29uc3RhbnRzJztcbmltcG9ydCB7IHNhdmVDdXN0b21FdmVudHMsIHNhdmVTZXR0aW5nc1NuYXBzaG90IH0gZnJvbSAnLi9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTdWdvcm9rdVNjZW5lM0QgfSBmcm9tICcuL3NjZW5lM2QnO1xuaW1wb3J0IHsgU3Vnb3Jva3VFbmdpbmUgfSBmcm9tICcuL3N1Z29yb2t1RW5naW5lJztcbmltcG9ydCB0eXBlIHtcbiAgRXZlbnRFZmZlY3RUeXBlLFxuICBHYW1lU2V0dGluZ3MsXG4gIE1pZEdhbWVKb2luUG9zaXRpb25Nb2RlLFxuICBQbGF5ZXJDb25maWcsXG4gIFBsYXllclJ1bnRpbWUsXG4gIFRpbGVFdmVudERlZixcbn0gZnJvbSAnLi90eXBlcyc7XG5cbnR5cGUgU2V0dXBUYWIgPSAncGxheWVycycgfCAnYm9hcmQnIHwgJ2V2ZW50cyc7XG50eXBlIEluR2FtZU1vZGFsID0gbnVsbCB8ICdqb2luJyB8ICdzZXR0aW5ncyc7XG5cbmV4cG9ydCBjbGFzcyBTdWdvcm9rdVVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmdpbmU6IFN1Z29yb2t1RW5naW5lO1xuICBwcml2YXRlIHNjZW5lM2Q6IFN1Z29yb2t1U2NlbmUzRDtcblxuICBwcml2YXRlIGFjdGl2ZVRhYjogU2V0dXBUYWIgPSAncGxheWVycyc7XG4gIHByaXZhdGUgc2VsZWN0ZWRCcnVzaElkID0gJ2Z3ZF8yJztcbiAgcHJpdmF0ZSBwZWVrQm9hcmQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaG93UmFua0RyYXdlciA9IHdpbmRvdy5pbm5lcldpZHRoID49IDk2MDtcblxuICAvLyBJbi1nYW1lIG1vZGFsICYgbWlkLWdhbWUgam9pbiBkcmFmdCBzdGF0ZVxuICBwcml2YXRlIGluR2FtZU1vZGFsOiBJbkdhbWVNb2RhbCA9IG51bGw7XG4gIHByaXZhdGUgam9pbkRyYWZ0OiBQbGF5ZXJDb25maWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBqb2luUG9zTW9kZTogTWlkR2FtZUpvaW5Qb3NpdGlvbk1vZGUgPSAnc3RhcnQnO1xuICBwcml2YXRlIGpvaW5Gb3JtRXJyb3IgPSAnJztcblxuICAvLyBDdXN0b20gZXZlbnQgZm9ybSBzdGF0ZVxuICBwcml2YXRlIG5ld0V2TmFtZSA9ICcnO1xuICBwcml2YXRlIG5ld0V2RGVzYyA9ICcnO1xuICBwcml2YXRlIG5ld0V2VHlwZTogRXZlbnRFZmZlY3RUeXBlID0gJ21vdmVfZm9yd2FyZCc7XG4gIHByaXZhdGUgbmV3RXZWYWx1ZSA9IDI7XG4gIHByaXZhdGUgbmV3RXZDb2xvciA9ICcjMTBCOTgxJztcbiAgcHJpdmF0ZSBuZXdFdkljb24gPSAnXHUyNjA1JztcbiAgcHJpdmF0ZSBldmVudEZvcm1FcnJvciA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBlbmdpbmU6IFN1Z29yb2t1RW5naW5lLCBzY2VuZTNkOiBTdWdvcm9rdVNjZW5lM0QpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuZW5naW5lID0gZW5naW5lO1xuICAgIHRoaXMuc2NlbmUzZCA9IHNjZW5lM2Q7XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NyZWVuID0gdGhpcy5lbmdpbmUuZ2V0U2NyZWVuKCk7XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5pbkdhbWVNb2RhbCA9IG51bGw7XG4gICAgICB0aGlzLnNjZW5lM2Quc2V0T25UaWxlQ2xpY2sobnVsbCk7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlKCk7XG4gICAgfSBlbHNlIGlmIChzY3JlZW4gPT09ICdzZXR1cCcpIHtcbiAgICAgIHRoaXMuaW5HYW1lTW9kYWwgPSBudWxsO1xuICAgICAgdGhpcy5yZW5kZXJTZXR1cCgpO1xuICAgIH0gZWxzZSBpZiAoc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRPblRpbGVDbGljayhudWxsKTtcbiAgICAgIHRoaXMucmVuZGVyUGxheWluZygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmluR2FtZU1vZGFsID0gbnVsbDtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRPblRpbGVDbGljayhudWxsKTtcbiAgICAgIHRoaXMucmVuZGVyR2FtZU92ZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLmVuZ2luZS5nZXRTZXR0aW5ncygpO1xuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtb3ZlcmxheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY3Jlc3RcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+M0QgXHUzMEM2XHUzMEZDXHUzMEQ2XHUzMEVCXHUzMEM4XHUzMEMzXHUzMEQ3XHU1M0NDXHU1MTZEPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPlx1MzBCMFx1MzBFOVx1MzBGM1x1MzBDOVx1MzBFRFx1MzBGQ1x1MzBFQlx1MzBGQlx1MzBEMVx1MzBGQ1x1MzBDNlx1MzBBM1x1MzBGQ1x1RkYwMTwvaDE+XG4gICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1zdWJcIj5cbiAgICAgICAgICAgIFx1N0FDQlx1NEY1M1x1MzBEQ1x1MzBGQ1x1MzBDOVx1MzA2RVx1NEUwQVx1MzA5Mlx1MzBCM1x1MzBERVx1MzA0Q1x1OERGM1x1MzA2RFx1MzA4Qlx1RkYwMTJcdTMwMUMxMDBcdTRFQkFcdTVCRkVcdTYyMjZcdUZGMDYxMFx1MzAxQzEwMFx1MzBERVx1MzBCOVx1MzA5Mlx1ODFFQVx1NzUzMVx1MzA2Qlx1MzBBQlx1MzBCOVx1MzBCRlx1MzBERVx1MzBBNFx1MzBCQVx1MzA2N1x1MzA0RFx1MzA4Qlx1MzA3Rlx1MzA5M1x1MzA2QVx1NzY4NFx1NTNDQ1x1NTE2RFx1MzBCMlx1MzBGQ1x1MzBFMFxuICAgICAgICAgIDwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VzXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImJhZGdlLXBpbGxcIj5cdUQ4M0RcdURDNjUgJHtzLnBsYXllckNvdW50fVx1NEVCQVx1NUJGRVx1NjIyNjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmFkZ2UtcGlsbFwiPlx1RDgzRFx1RERGQVx1RkUwRiAke3MudGlsZUNvdW50fVx1MzBERVx1MzBCOTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmFkZ2UtcGlsbFwiPlx1RDgzQ1x1REZBRiBcdTMwRDRcdTMwQzNcdTMwQkZcdTMwRUFcdTMwQjRcdTMwRkNcdTMwRUI6ICR7cy5leGFjdEdvYWwgPyAnT04nIDogJ09GRid9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJiYWRnZS1waWxsXCI+XHVEODNDXHVERkIyIFx1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1NTZERVx1NjU3MFx1NTQwOFx1MzA4Rlx1MzA1QjogJHtzLmVxdWFsaXplSm9pblJvbGxzID8gJ09OJyA6ICdPRkYnfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYmFkZ2UtcGlsbFwiPlx1MjcyOCBcdTMwQUJcdTMwQjlcdTMwQkZcdTMwRTBcdTk4MDVcdTc2RUVcdTVCRkVcdTVGREM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWFjdGlvbnNcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tdGl0bGUtc3RhcnRcIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeSBidG4tbGdcIiBhcmlhLWxhYmVsPVwiU3RhcnRcIj5cdUQ4M0NcdURGQjIgU1RBUlRcdUZGNUNcdTMwQjJcdTMwRkNcdTMwRTBcdTMwQjlcdTMwQkZcdTMwRkNcdTMwQzg8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tdGl0bGUtc2V0dXBcIiBjbGFzcz1cImJ0biBidG4tZ29sZCBidG4tbGdcIj5cdTI2OTlcdUZFMEYgXHU4QTczXHU3RDMwXHU4QTJEXHU1QjlBXHVGRjA4XHU0RUJBXHU2NTcwXHUzMEZCXHUzMERFXHUzMEI5XHUzMEZCXHU5ODA1XHU3NkVFXHVGRjA5PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRpdGxlLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVuZ2luZS5zdGFydE1hdGNoKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tdGl0bGUtc2V0dXAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMucGVla0JvYXJkID0gZmFsc2U7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRTY3JlZW4oJ3NldHVwJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclNldHVwKCk6IHZvaWQge1xuICAgIGNvbnN0IHNldHRpbmdzID0gdGhpcy5lbmdpbmUuZ2V0U2V0dGluZ3MoKTtcbiAgICBjb25zdCBpbnZhbGlkSW5kaWNlcyA9IHRoaXMuZ2V0SW52YWxpZFBsYXllckluZGljZXMoc2V0dGluZ3MpO1xuICAgIGNvbnN0IGhhc0ludmFsaWROYW1lcyA9IGludmFsaWRJbmRpY2VzLmxlbmd0aCA+IDA7XG5cbiAgICAvLyBBbGxvdyBjbGlja2luZyAzRCB0aWxlcyBkaXJlY3RseSBkdXJpbmcgTWFudWFsIGJvYXJkIHBsYWNlbWVudFxuICAgIGlmICh0aGlzLmFjdGl2ZVRhYiA9PT0gJ2JvYXJkJyAmJiBzZXR0aW5ncy5wbGFjZW1lbnRNb2RlID09PSAnbWFudWFsJykge1xuICAgICAgdGhpcy5zY2VuZTNkLnNldE9uVGlsZUNsaWNrKCh0aWxlSWR4KSA9PiB7XG4gICAgICAgIGlmICh0aWxlSWR4IDw9IDAgfHwgdGlsZUlkeCA+PSBzZXR0aW5ncy50aWxlQ291bnQpIHJldHVybjtcbiAgICAgICAgc2V0dGluZ3MudGlsZUFzc2lnbm1lbnRzW3RpbGVJZHhdID0gdGhpcy5zZWxlY3RlZEJydXNoSWQ7XG4gICAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY2VuZTNkLnNldE9uVGlsZUNsaWNrKG51bGwpO1xuICAgIH1cblxuICAgIGNvbnN0IHNoZWxsQ2xhc3MgPSB0aGlzLnBlZWtCb2FyZCA/ICdzZXR1cC1zaGVsbCBwZWVrLWJvYXJkJyA6ICdzZXR1cC1zaGVsbCc7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCIke3NoZWxsQ2xhc3N9XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzZXR1cC1oZWFkZXJcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJzZXR1cC10aXRsZVwiPlx1RDgzQ1x1REZCMiBcdTUzQ0NcdTUxNkRcdTMwQUJcdTMwQjlcdTMwQkZcdTMwREVcdTMwQTRcdTMwQkFcdThBMkRcdTVCOUE8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZXR1cC10YWJzXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwidGFiLWJ0biAke3RoaXMuYWN0aXZlVGFiID09PSAncGxheWVycycgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtdGFiPVwicGxheWVyc1wiPlx1RDgzRFx1REM2NSBcdTUzQzJcdTUyQTBcdTgwMDUgKCR7c2V0dGluZ3MucGxheWVyQ291bnR9XHU0RUJBKTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRhYi1idG4gJHt0aGlzLmFjdGl2ZVRhYiA9PT0gJ2JvYXJkJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS10YWI9XCJib2FyZFwiPlx1RDgzRFx1RERGQVx1RkUwRiBcdTMwREVcdTMwQjlcdTMwRkJcdTMwRUJcdTMwRkNcdTMwRUIgKCR7c2V0dGluZ3MudGlsZUNvdW50fVx1MzBERVx1MzBCOSk8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJ0YWItYnRuICR7dGhpcy5hY3RpdmVUYWIgPT09ICdldmVudHMnID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLXRhYj1cImV2ZW50c1wiPlx1MjcyOCBcdTk4MDVcdTc2RUVcdTRGNUNcdTYyMTA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tdG9nZ2xlLXBlZWtcIiBjbGFzcz1cImJ0biBidG4tc21cIj4ke3RoaXMucGVla0JvYXJkID8gJ1x1NTE2OFx1NzUzQlx1OTc2Mlx1OEEyRFx1NUI5QScgOiAnM0RcdTMwRENcdTMwRkNcdTMwQzlcdTMwOTJcdTg5OEJcdTMwOEInfTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNldHVwLWJvZHlcIiBpZD1cInNldHVwLWJvZHlcIj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNldHVwLWZvb3RlclwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBoYXNJbnZhbGlkTmFtZXNcbiAgICAgICAgICAgICAgICA/IGA8c3BhbiBpZD1cInNldHVwLXZhbGlkYXRpb25cIiBjbGFzcz1cInZhbGlkYXRpb24tbXNnXCI+XHUyNkEwIFx1NjcyQVx1NTE2NVx1NTI5Qlx1MzA2RVx1NTNDMlx1NTJBMFx1ODAwNVx1NTQwRFx1MzA0Q1x1MzA0Mlx1MzA4QVx1MzA3RVx1MzA1OVx1RkYwOFx1NTQwRFx1NTI0RFx1MzA2Rlx1NUZDNVx1OTgwOFx1MzA2N1x1MzA1OVx1RkYxQSR7aW52YWxpZEluZGljZXMuc2xpY2UoMCwgNSkubWFwKChpKSA9PiBgIyR7aSArIDF9YCkuam9pbignLCAnKX0ke2ludmFsaWRJbmRpY2VzLmxlbmd0aCA+IDUgPyAnXHUyMDI2JyA6ICcnfVx1RkYwOTwvc3Bhbj5gXG4gICAgICAgICAgICAgICAgOiBgPHNwYW4gaWQ9XCJzZXR1cC12YWxpZGF0aW9uXCIgc3R5bGU9XCJmb250LXNpemU6MTNweDtmb250LXdlaWdodDo3MDA7Y29sb3I6IzE5N2M2OTtcIj5cdTI3MTMgXHU2RTk2XHU1MDk5T0tcdUZGMDFcdUZGMDgke3NldHRpbmdzLnBsYXllckNvdW50fVx1NEVCQSAvICR7c2V0dGluZ3MudGlsZUNvdW50fVx1MzBERVx1MzBCOSAvIFx1MzBENFx1MzBDM1x1MzBCRlx1MzBFQToke3NldHRpbmdzLmV4YWN0R29hbCA/ICdPTicgOiAnT0ZGJ30gLyBcdTU2REVcdTY1NzBcdTU0MDhcdTMwOEZcdTMwNUI6JHtzZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscyA/ICdPTicgOiAnT0ZGJ31cdUZGMDk8L3NwYW4+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3ctd3JhcFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zZXR1cC1iYWNrXCIgY2xhc3M9XCJidG5cIj5cdTMwQkZcdTMwQTRcdTMwQzhcdTMwRUJcdTMwNzg8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc2V0dXAtbGF1bmNoXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiAke2hhc0ludmFsaWROYW1lcyA/ICdkaXNhYmxlZCcgOiAnJ30+XHVEODNDXHVERkIyIFx1MzA1M1x1MzA2RVx1OEEyRFx1NUI5QVx1MzA2N1x1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOFx1RkYwMTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbCgnLnRhYi1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5hY3RpdmVUYWIgPSAoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LnRhYiBhcyBTZXR1cFRhYjtcbiAgICAgICAgdGhpcy5yZW5kZXJTZXR1cCgpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi10b2dnbGUtcGVlaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnBlZWtCb2FyZCA9ICF0aGlzLnBlZWtCb2FyZDtcbiAgICAgIHRoaXMuc2NlbmUzZC5zZXRDYW1lcmFNb2RlKCdvdmVydmlldycpO1xuICAgICAgdGhpcy5yZW5kZXJTZXR1cCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2V0dXAtYmFjaycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnBlZWtCb2FyZCA9IGZhbHNlO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0U2NyZWVuKCd0aXRsZScpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2V0dXAtbGF1bmNoJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgY3VycmVudEludmFsaWQgPSB0aGlzLmdldEludmFsaWRQbGF5ZXJJbmRpY2VzKHRoaXMuZW5naW5lLmdldFNldHRpbmdzKCkpO1xuICAgICAgaWYgKGN1cnJlbnRJbnZhbGlkLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5hY3RpdmVUYWIgPSAncGxheWVycyc7XG4gICAgICAgIHRoaXMucmVuZGVyU2V0dXAoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnBlZWtCb2FyZCA9IGZhbHNlO1xuICAgICAgdm9pZCBzYXZlU2V0dGluZ3NTbmFwc2hvdCh0aGlzLmVuZ2luZS5nZXRTZXR0aW5ncygpKTtcbiAgICAgIHRoaXMuZW5naW5lLnN0YXJ0TWF0Y2goKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGJvZHkgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3NldHVwLWJvZHknKSBhcyBIVE1MRWxlbWVudDtcbiAgICBpZiAodGhpcy5hY3RpdmVUYWIgPT09ICdwbGF5ZXJzJykge1xuICAgICAgdGhpcy5yZW5kZXJQbGF5ZXJzVGFiKGJvZHksIHNldHRpbmdzKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlVGFiID09PSAnYm9hcmQnKSB7XG4gICAgICB0aGlzLnJlbmRlckJvYXJkVGFiKGJvZHksIHNldHRpbmdzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJFdmVudHNUYWIoYm9keSwgc2V0dGluZ3MpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGxheWVyc1RhYihjb250YWluZXI6IEhUTUxFbGVtZW50LCBzZXR0aW5nczogR2FtZVNldHRpbmdzKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSBzZXR0aW5ncy5wbGF5ZXJDb3VudDtcbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICA8aDM+XHU1QkZFXHU2MjI2XHU0RUJBXHU2NTcwXHVGRjA4Mlx1MzAxQzEwMFx1NEVCQVx1RkYwOTwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyb3ctd3JhcFwiPlxuICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImZpZWxkLWxhYmVsXCI+XHU0RUJBXHU2NTcwOjwvbGFiZWw+XG4gICAgICAgICAgPGlucHV0IGlkPVwiaW5wdXQtcGxheWVyLWNvdW50XCIgY2xhc3M9XCJpbnB1dC1ib3hcIiB0eXBlPVwibnVtYmVyXCIgbWluPVwiMlwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtjb3VudH1cIiBzdHlsZT1cIndpZHRoOjg2cHg7XCI+XG4gICAgICAgICAgPGlucHV0IGlkPVwicmFuZ2UtcGxheWVyLWNvdW50XCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMlwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtjb3VudH1cIiBzdHlsZT1cImZsZXg6MTttaW4td2lkdGg6MTQwcHg7XCI+XG4gICAgICAgICAgJHtbMiwgNCwgOCwgMjAsIDUwLCAxMDBdXG4gICAgICAgICAgICAubWFwKChuKSA9PiBgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gcHJlc2V0LWNvdW50XCIgZGF0YS1jb3VudD1cIiR7bn1cIj4ke259XHU0RUJBPC9idXR0b24+YClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyb3ctd3JhcFwiIHN0eWxlPVwibWFyZ2luLXRvcDoxMHB4O1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYXV0b2ZpbGwtbmFtZXNcIiBjbGFzcz1cImJ0biBidG4tc20gYnRuLXRlYWxcIj5cdTdBN0FcdTc2N0RcdTMwNkVcdTU0MERcdTUyNERcdTMwOTJcdTgxRUFcdTUyRDVcdTUxNjVcdTUyOUI8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWNsZWFyLW5hbWVzXCIgY2xhc3M9XCJidG4gYnRuLXNtXCI+XHU1NDBEXHU1MjREXHUzMDkyXHUzMEFGXHUzMEVBXHUzMEEyPC9idXR0b24+XG4gICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjojNmU1NTQ0O1wiPlx1MjAzQlx1NTNDMlx1NTJBMFx1ODAwNVx1MzA2RVx1NTQwRFx1NTI0RFx1MzA2Rlx1NUZDNVx1OTgwOFx1MzA2N1x1MzA1OVx1MzAwMlx1NzUzQlx1NTBDRlx1MzA2Rlx1MzBBMlx1MzBDM1x1MzBEN1x1MzBFRFx1MzBGQ1x1MzBDOVx1MzA3RVx1MzA1Rlx1MzA2Rlx1MzBBMlx1MzBBNFx1MzBCM1x1MzBGM1x1OTA3OFx1NjI5RVx1MzA0Q1x1MzA2N1x1MzA0RFx1MzA3RVx1MzA1OVx1MzAwMjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInBsYXllcnMtZ3JpZFwiIGlkPVwicGxheWVycy1ncmlkXCI+PC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGFwcGx5UGxheWVyQ291bnQgPSAobmV4dENvdW50OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgyLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQobmV4dENvdW50IHx8IDIpKSk7XG4gICAgICBjb25zdCBwbGF5ZXJzID0gWy4uLnNldHRpbmdzLnBsYXllcnNdO1xuICAgICAgd2hpbGUgKHBsYXllcnMubGVuZ3RoIDwgY2xhbXBlZCkge1xuICAgICAgICBwbGF5ZXJzLnB1c2goY3JlYXRlUGxheWVyQ29uZmlnKHBsYXllcnMubGVuZ3RoKSk7XG4gICAgICB9XG4gICAgICBzZXR0aW5ncy5wbGF5ZXJDb3VudCA9IGNsYW1wZWQ7XG4gICAgICBzZXR0aW5ncy5wbGF5ZXJzID0gcGxheWVycy5zbGljZSgwLCBjbGFtcGVkKTtcbiAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgfTtcblxuICAgIGNvbnN0IG51bUlucHV0ID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNpbnB1dC1wbGF5ZXItY291bnQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIGNvbnN0IHJhbmdlSW5wdXQgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI3JhbmdlLXBsYXllci1jb3VudCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgbnVtSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4gYXBwbHlQbGF5ZXJDb3VudChOdW1iZXIobnVtSW5wdXQudmFsdWUpKSk7XG4gICAgcmFuZ2VJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiBhcHBseVBsYXllckNvdW50KE51bWJlcihyYW5nZUlucHV0LnZhbHVlKSkpO1xuICAgIHJhbmdlSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBudW1JbnB1dC52YWx1ZSA9IHJhbmdlSW5wdXQudmFsdWU7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnByZXNldC1jb3VudCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBhcHBseVBsYXllckNvdW50KE51bWJlcigoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LmNvdW50KSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLWF1dG9maWxsLW5hbWVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2V0dGluZ3MucGxheWVyQ291bnQ7IGkrKykge1xuICAgICAgICBpZiAoIXNldHRpbmdzLnBsYXllcnNbaV0ubmFtZS50cmltKCkpIHtcbiAgICAgICAgICBzZXR0aW5ncy5wbGF5ZXJzW2ldLm5hbWUgPSBjcmVhdGVQbGF5ZXJDb25maWcoaSkubmFtZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5lbmdpbmUudXBkYXRlU2V0dGluZ3MoeyAuLi5zZXR0aW5ncyB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLWNsZWFyLW5hbWVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2V0dGluZ3MucGxheWVyQ291bnQ7IGkrKykge1xuICAgICAgICBzZXR0aW5ncy5wbGF5ZXJzW2ldLm5hbWUgPSAnJztcbiAgICAgIH1cbiAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBncmlkID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNwbGF5ZXJzLWdyaWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgICBjb25zdCBmcmFnID0gZG9jdW1lbnQuY3JlYXRlRG9jdW1lbnRGcmFnbWVudCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2V0dGluZ3MucGxheWVyQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgcCA9IHNldHRpbmdzLnBsYXllcnNbaV07XG4gICAgICBjb25zdCBpc0ludmFsaWQgPSAhcC5uYW1lLnRyaW0oKTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHBsYXllci1lZGl0LWNhcmQgJHtpc0ludmFsaWQgPyAnaW52YWxpZCcgOiAnJ31gO1xuXG4gICAgICBjb25zdCBhdmF0YXJIdG1sID0gdGhpcy5yZW5kZXJBdmF0YXJIdG1sKHAsIDQ0KTtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICAke2F2YXRhckh0bWx9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGF5ZXItZWRpdC1maWVsZHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicm93LXdyYXBcIiBzdHlsZT1cImdhcDo2cHg7XCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjojNmU1NTQ0O1wiPiMke2kgKyAxfTwvc3Bhbj5cbiAgICAgICAgICAgIDxpbnB1dCBjbGFzcz1cImlucHV0LWJveCBuYW1lLWlucHV0ICR7aXNJbnZhbGlkID8gJ2ludmFsaWQnIDogJyd9XCIgdHlwZT1cInRleHRcIiBtYXhsZW5ndGg9XCIyMFwiIHBsYWNlaG9sZGVyPVwiXHU1NDBEXHU1MjREXHVGRjA4XHU1RkM1XHU5ODA4XHVGRjA5XCIgdmFsdWU9XCIke3RoaXMuZXNjYXBlQXR0cihwLm5hbWUpfVwiIHN0eWxlPVwiZmxleDoxO21pbi13aWR0aDoxMDBweDtwYWRkaW5nOjVweCA4cHg7Zm9udC1zaXplOjEzcHg7XCI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1pbmktdG9vbHNcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjb2xvci1zd2F0Y2hcIiB0aXRsZT1cIlx1ODI3Mlx1MzA5Mlx1NTkwOVx1NjZGNFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3AuY29sb3J9O1wiPjwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc20gYnRuLXByZXNldC1pY29uXCIgdGl0bGU9XCJcdTMwQTJcdTMwQTRcdTMwQjNcdTMwRjNcdTMwOTJcdTU5MDlcdTY2RjRcIiBzdHlsZT1cInBhZGRpbmc6M3B4IDdweDtmb250LXNpemU6MTFweDtcIj5cdTMwQTJcdTMwQTRcdTMwQjNcdTMwRjM8L2J1dHRvbj5cbiAgICAgICAgICAgIDxsYWJlbCBjbGFzcz1cImZpbGUtbGFiZWxcIiB0aXRsZT1cIlx1NzUzQlx1NTBDRlx1MzA5Mlx1MzBBMlx1MzBDM1x1MzBEN1x1MzBFRFx1MzBGQ1x1MzBDOVwiPlxuICAgICAgICAgICAgICBcdUQ4M0RcdURDRjcgXHU3NTNCXHU1MENGXG4gICAgICAgICAgICAgIDxpbnB1dCB0eXBlPVwiZmlsZVwiIGFjY2VwdD1cImltYWdlLypcIj5cbiAgICAgICAgICAgIDwvbGFiZWw+XG4gICAgICAgICAgICAke3AuYXZhdGFyRGF0YVVybCA/ICc8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSBidG4tY2xlYXItaW1nXCIgc3R5bGU9XCJwYWRkaW5nOjNweCA2cHg7Zm9udC1zaXplOjExcHg7XCI+XHUwMEQ3PC9idXR0b24+JyA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IG5hbWVJbnB1dCA9IGNhcmQucXVlcnlTZWxlY3RvcignLm5hbWUtaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgICAgbmFtZUlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICBwLm5hbWUgPSBuYW1lSW5wdXQudmFsdWU7XG4gICAgICAgIGNvbnN0IGVtcHR5ID0gIXAubmFtZS50cmltKCk7XG4gICAgICAgIG5hbWVJbnB1dC5jbGFzc0xpc3QudG9nZ2xlKCdpbnZhbGlkJywgZW1wdHkpO1xuICAgICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2ludmFsaWQnLCBlbXB0eSk7XG4gICAgICAgIHRoaXMucmVmcmVzaFNldHVwVmFsaWRhdGlvbkZvb3RlcigpO1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQucXVlcnlTZWxlY3RvcignLmNvbG9yLXN3YXRjaCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgY29uc3QgaWR4ID0gVE9LRU5fQ09MT1JTLmluZGV4T2YocC5jb2xvcik7XG4gICAgICAgIHAuY29sb3IgPSBUT0tFTl9DT0xPUlNbKGlkeCArIDEpICUgVE9LRU5fQ09MT1JTLmxlbmd0aF07XG4gICAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgICB9KTtcblxuICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcuYnRuLXByZXNldC1pY29uJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBjb25zdCBpZHggPSBQUkVTRVRfQVZBVEFSUy5maW5kSW5kZXgoKGEpID0+IGEuaWQgPT09IHAuYXZhdGFyUHJlc2V0KTtcbiAgICAgICAgcC5hdmF0YXJQcmVzZXQgPSBQUkVTRVRfQVZBVEFSU1soaWR4ICsgMSkgJSBQUkVTRVRfQVZBVEFSUy5sZW5ndGhdLmlkO1xuICAgICAgICBwLmF2YXRhckRhdGFVcmwgPSBudWxsO1xuICAgICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGZpbGVJbnB1dCA9IGNhcmQucXVlcnlTZWxlY3RvcignaW5wdXRbdHlwZT1cImZpbGVcIl0nKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgICAgZmlsZUlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsIGFzeW5jICgpID0+IHtcbiAgICAgICAgY29uc3QgZmlsZSA9IGZpbGVJbnB1dC5maWxlcz8uWzBdO1xuICAgICAgICBpZiAoIWZpbGUpIHJldHVybjtcbiAgICAgICAgY29uc3QgZGF0YVVybCA9IGF3YWl0IHRoaXMucmVzaXplVXBsb2FkZWRBdmF0YXIoZmlsZSk7XG4gICAgICAgIGlmIChkYXRhVXJsKSB7XG4gICAgICAgICAgcC5hdmF0YXJEYXRhVXJsID0gZGF0YVVybDtcbiAgICAgICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgY2FyZC5xdWVyeVNlbGVjdG9yKCcuYnRuLWNsZWFyLWltZycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgcC5hdmF0YXJEYXRhVXJsID0gbnVsbDtcbiAgICAgICAgdGhpcy5lbmdpbmUudXBkYXRlU2V0dGluZ3MoeyAuLi5zZXR0aW5ncyB9KTtcbiAgICAgIH0pO1xuXG4gICAgICBmcmFnLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgICBncmlkLmFwcGVuZENoaWxkKGZyYWcpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb2FyZFRhYihjb250YWluZXI6IEhUTUxFbGVtZW50LCBzZXR0aW5nczogR2FtZVNldHRpbmdzKTogdm9pZCB7XG4gICAgY29uc3QgZXZlbnRzID0gdGhpcy5lbmdpbmUuZ2V0RXZlbnRzKCk7XG4gICAgY29uc3QgZXZlbnRzTWFwID0gdGhpcy5lbmdpbmUuZ2V0RXZlbnRzTWFwKCk7XG5cbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICA8aDM+XHUzMERFXHUzMEI5XHU2NTcwXHUzMDY4XHUzMEI0XHUzMEZDXHUzMEVCXHUzMEVCXHUzMEZDXHUzMEVCPC9oMz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCI+XG4gICAgICAgICAgPGxhYmVsIGNsYXNzPVwiZmllbGQtbGFiZWxcIj5cdTMwREVcdTMwQjlcdTY1NzBcdUZGMDgxMFx1MzAxQzEwMFx1RkYwOTo8L2xhYmVsPlxuICAgICAgICAgIDxpbnB1dCBpZD1cImlucHV0LXRpbGUtY291bnRcIiBjbGFzcz1cImlucHV0LWJveFwiIHR5cGU9XCJudW1iZXJcIiBtaW49XCIxMFwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtzZXR0aW5ncy50aWxlQ291bnR9XCIgc3R5bGU9XCJ3aWR0aDo4MnB4O1wiPlxuICAgICAgICAgIDxpbnB1dCBpZD1cInJhbmdlLXRpbGUtY291bnRcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIxMFwiIG1heD1cIjEwMFwiIHZhbHVlPVwiJHtzZXR0aW5ncy50aWxlQ291bnR9XCIgc3R5bGU9XCJmbGV4OjE7bWluLXdpZHRoOjE0MHB4O1wiPlxuICAgICAgICAgICR7WzE1LCAzMCwgNTAsIDEwMF1cbiAgICAgICAgICAgIC5tYXAoKG4pID0+IGA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSBwcmVzZXQtdGlsZXNcIiBkYXRhLXRpbGVzPVwiJHtufVwiPiR7bn1cdTMwREVcdTMwQjk8L2J1dHRvbj5gKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRvZ2dsZS1yb3dcIiBzdHlsZT1cIm1hcmdpbi10b3A6OHB4O1wiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmllbGQtbGFiZWxcIj5cdUQ4M0NcdURGQUYgXHUzMEQ0XHUzMEMzXHUzMEJGXHUzMEVBXHUzMEI0XHUzMEZDXHUzMEVCXHU4QTJEXHU1QjlBPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6IzZlNTU0NDtcIj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBzZXR0aW5ncy5leGFjdEdvYWxcbiAgICAgICAgICAgICAgICAgID8gJ09OXHVGRjFBXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEXHUzMDZFXHU3NkVFXHUzMDRDXHUzMEI0XHUzMEZDXHUzMEVCXHUzMDZCXHUzMEQ0XHUzMEMzXHUzMEJGXHUzMEVBXHU0RTAwXHU4MUY0XHUzMDU3XHUzMDZBXHUzMDQ0XHUzMDY4XHUzMEI0XHUzMEZDXHUzMEVCXHUzMDZCXHUzMDZBXHUzMDg5XHUzMDVBXHUzMDAxXHU0RjU5XHUzMDYzXHUzMDVGXHU2NTcwXHUzMDYwXHUzMDUxXHU2MjNCXHUzMDhBXHUzMDdFXHUzMDU5XHUzMDAyJ1xuICAgICAgICAgICAgICAgICAgOiAnT0ZGXHVGRjFBXHUzMEI0XHUzMEZDXHUzMEVCXHU0RUU1XHU0RTBBXHUzMDZFXHU3NkVFXHUzMDRDXHU1MUZBXHUzMDhDXHUzMDcwXHUzMDVEXHUzMDZFXHUzMDdFXHUzMDdFXHUzMEI0XHUzMEZDXHUzMEVCXHU2MjcxXHUzMDQ0XHUzMDZCXHUzMDZBXHUzMDhBXHUzMDdFXHUzMDU5XHUzMDAyJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXRvZ2dsZS1leGFjdFwiIGNsYXNzPVwiYnRuIHN3aXRjaC1idG4gJHtzZXR0aW5ncy5leGFjdEdvYWwgPyAnYnRuLXRlYWwnIDogJyd9XCI+XG4gICAgICAgICAgICAke3NldHRpbmdzLmV4YWN0R29hbCA/ICdPTlx1RkYwOFx1MzBENFx1MzBDM1x1MzBCRlx1MzBFQVx1RkYwOScgOiAnT0ZGXHVGRjA4XHU5MDFBXHU1RTM4XHVGRjA5J31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0b2dnbGUtcm93XCIgc3R5bGU9XCJtYXJnaW4tdG9wOjRweDtib3JkZXItdG9wOjFweCBkYXNoZWQgI2U2ZDFiMTtwYWRkaW5nLXRvcDoxMHB4O1wiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZmllbGQtbGFiZWxcIj5cdUQ4M0NcdURGQjIgXHU5MDE0XHU0RTJEXHU1M0MyXHU1MkEwXHU2NjQyXHUzMDZFXHUzMEMwXHUzMEE0XHUzMEI5XHU1NkRFXHU2NTcwXHU1NDA4XHUzMDhGXHUzMDVCPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6IzZlNTU0NDtcIj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICBzZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xsc1xuICAgICAgICAgICAgICAgICAgPyAnT05cdUZGMUFcdTkwMTRcdTRFMkRcdTUzQzJcdTUyQTBcdTMwNTdcdTMwNUZcdTMwRDdcdTMwRUNcdTMwQTRcdTMwRTRcdTMwRkNcdTMwODJcdTMwMDFcdTRFRDZcdTMwNkVcdTUzQzJcdTUyQTBcdTgwMDVcdTMwNENcdTMwNTlcdTMwNjdcdTMwNkJcdTYzMkZcdTMwNjNcdTMwNUZcdTU2REVcdTY1NzBcdTMwNkJcdThGRkRcdTMwNDRcdTMwNjRcdTMwNEZcdTMwN0VcdTMwNjdcdTkwMjNcdTdEOUFcdTMwNjdcdTMwQzBcdTMwQTRcdTMwQjlcdTMwOTJcdTYzMkZcdTMwOENcdTMwN0VcdTMwNTlcdTMwMDInXG4gICAgICAgICAgICAgICAgICA6ICdPRkZcdUZGMUFcdTkwMTRcdTRFMkRcdTUzQzJcdTUyQTBcdTMwNTdcdTMwNUZcdTMwRDdcdTMwRUNcdTMwQTRcdTMwRTRcdTMwRkNcdTMwODJcdTMwMDFcdTkwMUFcdTVFMzhcdTMwNjlcdTMwNEFcdTMwOEExXHUzMEJGXHUzMEZDXHUzMEYzXHUzMDZCXHUzMDY0XHUzMDREMVx1NTZERVx1MzA2MFx1MzA1MVx1MzBDMFx1MzBBNFx1MzBCOVx1MzA5Mlx1NjMyRlx1MzA4QVx1MzA3RVx1MzA1OVx1MzAwMidcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi10b2dnbGUtZXF1YWxpemVcIiBjbGFzcz1cImJ0biBzd2l0Y2gtYnRuICR7c2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHMgPyAnYnRuLXRlYWwnIDogJyd9XCI+XG4gICAgICAgICAgICAke3NldHRpbmdzLmVxdWFsaXplSm9pblJvbGxzID8gJ09OXHVGRjA4XHU1NkRFXHU2NTcwXHU1NDA4XHUzMDhGXHUzMDVCXHVGRjA5JyA6ICdPRkZcdUZGMDgxXHU1NkRFXHUzMDVBXHUzMDY0XHVGRjA5J31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICA8aDM+XHUzMERFXHUzMEI5XHUzMDZFXHU5MTREXHU3RjZFXHU2NUI5XHU2Q0Q1PC9oMz5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjEwcHg7XCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tb2RlLXJhbmRvbVwiIGNsYXNzPVwiYnRuIGJ0bi1zbSAke3NldHRpbmdzLnBsYWNlbWVudE1vZGUgPT09ICdyYW5kb20nID8gJ2J0bi1nb2xkJyA6ICcnfVwiPlx1RDgzQ1x1REZCMiBcdTMwRTlcdTMwRjNcdTMwQzBcdTMwRTBcdTkxNERcdTdGNkU8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW1vZGUtbWFudWFsXCIgY2xhc3M9XCJidG4gYnRuLXNtICR7c2V0dGluZ3MucGxhY2VtZW50TW9kZSA9PT0gJ21hbnVhbCcgPyAnYnRuLWdvbGQnIDogJyd9XCI+XHUyNzBGXHVGRTBGIFx1NjI0Qlx1NTJENVx1OTE0RFx1N0Y2RVx1RkYwOFx1MzBERVx1MzBCOVx1OTA3OFx1NjI5RVx1RkYwOTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBpZD1cInBsYWNlbWVudC1wYW5lbFwiPjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGFwcGx5VGlsZUNvdW50ID0gKG5leHRUaWxlczogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZChuZXh0VGlsZXMgfHwgMzApKSk7XG4gICAgICBzZXR0aW5ncy50aWxlQ291bnQgPSBjbGFtcGVkO1xuICAgICAgaWYgKHNldHRpbmdzLnBsYWNlbWVudE1vZGUgPT09ICdyYW5kb20nKSB7XG4gICAgICAgIHNldHRpbmdzLnRpbGVBc3NpZ25tZW50cyA9IGdlbmVyYXRlUmFuZG9tQXNzaWdubWVudHMoXG4gICAgICAgICAgY2xhbXBlZCxcbiAgICAgICAgICBzZXR0aW5ncy5lbmFibGVkRXZlbnRJZHMsXG4gICAgICAgICAgc2V0dGluZ3MucmFuZG9tRXZlbnRSYXRpb1xuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5lbmdpbmUudXBkYXRlU2V0dGluZ3MoeyAuLi5zZXR0aW5ncyB9KTtcbiAgICB9O1xuXG4gICAgY29uc3QgdGlsZU51bSA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjaW5wdXQtdGlsZS1jb3VudCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3QgdGlsZVJhbmdlID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNyYW5nZS10aWxlLWNvdW50JykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aWxlTnVtLmFkZEV2ZW50TGlzdGVuZXIoJ2NoYW5nZScsICgpID0+IGFwcGx5VGlsZUNvdW50KE51bWJlcih0aWxlTnVtLnZhbHVlKSkpO1xuICAgIHRpbGVSYW5nZS5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiBhcHBseVRpbGVDb3VudChOdW1iZXIodGlsZVJhbmdlLnZhbHVlKSkpO1xuICAgIHRpbGVSYW5nZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRpbGVOdW0udmFsdWUgPSB0aWxlUmFuZ2UudmFsdWU7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnByZXNldC10aWxlcycpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBhcHBseVRpbGVDb3VudChOdW1iZXIoKGJ0biBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC50aWxlcykpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi10b2dnbGUtZXhhY3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2V0dGluZ3MuZXhhY3RHb2FsID0gIXNldHRpbmdzLmV4YWN0R29hbDtcbiAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2J0bi10b2dnbGUtZXF1YWxpemUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHMgPSAhc2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHM7XG4gICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbW9kZS1yYW5kb20nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgc2V0dGluZ3MucGxhY2VtZW50TW9kZSA9ICdyYW5kb20nO1xuICAgICAgdGhpcy5lbmdpbmUudXBkYXRlU2V0dGluZ3MoeyAuLi5zZXR0aW5ncyB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLW1vZGUtbWFudWFsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHNldHRpbmdzLnBsYWNlbWVudE1vZGUgPSAnbWFudWFsJztcbiAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBwYW5lbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjcGxhY2VtZW50LXBhbmVsJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgaWYgKHNldHRpbmdzLnBsYWNlbWVudE1vZGUgPT09ICdyYW5kb20nKSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHNldHRpbmdzLnJhbmRvbUV2ZW50UmF0aW8gKiAxMDApO1xuICAgICAgcGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicm93LXdyYXBcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MTBweDtcIj5cbiAgICAgICAgICA8bGFiZWwgY2xhc3M9XCJmaWVsZC1sYWJlbFwiPlx1MzBBNFx1MzBEOVx1MzBGM1x1MzBDOFx1MzBERVx1MzBCOVx1NTI3Mlx1NTQwOCAoJHtwY3R9JSk6PC9sYWJlbD5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJyYW5nZS1ldi1yYXRpb1wiIHR5cGU9XCJyYW5nZVwiIG1pbj1cIjEwXCIgbWF4PVwiOTBcIiBzdGVwPVwiNVwiIHZhbHVlPVwiJHtwY3R9XCIgc3R5bGU9XCJmbGV4OjE7bWluLXdpZHRoOjEzMHB4O1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tcmVyb2xsLWJvYXJkXCIgY2xhc3M9XCJidG4gYnRuLXNtIGJ0bi10ZWFsXCI+XHVEODNEXHVERDA0IFx1MzBFOVx1MzBGM1x1MzBDMFx1MzBFMFx1NTE4RFx1OTE0RFx1N0Y2RTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjojNmU1NTQ0O21hcmdpbi1ib3R0b206NnB4O1wiPlx1MzBFOVx1MzBGM1x1MzBDMFx1MzBFMFx1NTAxOVx1ODhEQ1x1MzA2Qlx1NTQyQlx1MzA4MVx1MzA4Qlx1OTgwNVx1NzZFRVx1RkYwOFx1MzBBRlx1MzBFQVx1MzBDM1x1MzBBRlx1MzA2N09OL09GRlx1RkYwOTo8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImV2ZW50LWNoaXBzXCI+XG4gICAgICAgICAgJHtldmVudHNcbiAgICAgICAgICAgIC5maWx0ZXIoKGUpID0+IGUuaWQgIT09ICdub3JtYWwnKVxuICAgICAgICAgICAgLm1hcCgoZSkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBvbiA9IHNldHRpbmdzLmVuYWJsZWRFdmVudElkcy5pbmNsdWRlcyhlLmlkKTtcbiAgICAgICAgICAgICAgcmV0dXJuIGA8YnV0dG9uIGNsYXNzPVwiZXZlbnQtY2hpcCAke29uID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtZWlkPVwiJHtlLmlkfVwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZGlzcGxheTppbmxpbmUtYmxvY2s7d2lkdGg6MTJweDtoZWlnaHQ6MTJweDtib3JkZXItcmFkaXVzOjRweDtiYWNrZ3JvdW5kOiR7ZS5jb2xvcn07Ym9yZGVyOjFweCBzb2xpZCAjNGEyZDFhO1wiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAke3RoaXMuZXNjYXBlSHRtbChlLm5hbWUpfVxuICAgICAgICAgICAgICA8L2J1dHRvbj5gO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCByYXRpb1NsaWRlciA9IHBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyNyYW5nZS1ldi1yYXRpbycpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICByYXRpb1NsaWRlci5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICAgIHNldHRpbmdzLnJhbmRvbUV2ZW50UmF0aW8gPSBOdW1iZXIocmF0aW9TbGlkZXIudmFsdWUpIC8gMTAwO1xuICAgICAgICBzZXR0aW5ncy50aWxlQXNzaWdubWVudHMgPSBnZW5lcmF0ZVJhbmRvbUFzc2lnbm1lbnRzKFxuICAgICAgICAgIHNldHRpbmdzLnRpbGVDb3VudCxcbiAgICAgICAgICBzZXR0aW5ncy5lbmFibGVkRXZlbnRJZHMsXG4gICAgICAgICAgc2V0dGluZ3MucmFuZG9tRXZlbnRSYXRpb1xuICAgICAgICApO1xuICAgICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVyb2xsLWJvYXJkJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBzZXR0aW5ncy50aWxlQXNzaWdubWVudHMgPSBnZW5lcmF0ZVJhbmRvbUFzc2lnbm1lbnRzKFxuICAgICAgICAgIHNldHRpbmdzLnRpbGVDb3VudCxcbiAgICAgICAgICBzZXR0aW5ncy5lbmFibGVkRXZlbnRJZHMsXG4gICAgICAgICAgc2V0dGluZ3MucmFuZG9tRXZlbnRSYXRpb1xuICAgICAgICApO1xuICAgICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHBhbmVsLnF1ZXJ5U2VsZWN0b3JBbGwoJy5ldmVudC1jaGlwJykuZm9yRWFjaCgoY2hpcCkgPT4ge1xuICAgICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgICAgY29uc3QgZWlkID0gKGNoaXAgYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQuZWlkITtcbiAgICAgICAgICBpZiAoc2V0dGluZ3MuZW5hYmxlZEV2ZW50SWRzLmluY2x1ZGVzKGVpZCkpIHtcbiAgICAgICAgICAgIHNldHRpbmdzLmVuYWJsZWRFdmVudElkcyA9IHNldHRpbmdzLmVuYWJsZWRFdmVudElkcy5maWx0ZXIoKGlkKSA9PiBpZCAhPT0gZWlkKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgc2V0dGluZ3MuZW5hYmxlZEV2ZW50SWRzLnB1c2goZWlkKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgc2V0dGluZ3MudGlsZUFzc2lnbm1lbnRzID0gZ2VuZXJhdGVSYW5kb21Bc3NpZ25tZW50cyhcbiAgICAgICAgICAgIHNldHRpbmdzLnRpbGVDb3VudCxcbiAgICAgICAgICAgIHNldHRpbmdzLmVuYWJsZWRFdmVudElkcyxcbiAgICAgICAgICAgIHNldHRpbmdzLnJhbmRvbUV2ZW50UmF0aW9cbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHBhbmVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCIgc3R5bGU9XCJqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjttYXJnaW4tYm90dG9tOjhweDtcIj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjojNmU1NTQ0O1wiPjEpIFx1OTE0RFx1N0Y2RVx1MzA1N1x1MzA1Rlx1MzA0NFx1OTgwNVx1NzZFRVx1MzA5Mlx1OTA3OFx1MzA5M1x1MzA2N1x1MzAwMVx1NEUwQlx1MzA2RVx1MzBERVx1MzBCOVx1RkYwOFx1MzA3RVx1MzA1Rlx1MzA2RjNEXHUzMERDXHUzMEZDXHUzMEM5XHU0RTBBXHUzMDZFXHUzMERFXHUzMEI5XHVGRjA5XHUzMDkyXHUzMEFGXHUzMEVBXHUzMEMzXHUzMEFGXHVGRjAxPC9zcGFuPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyb3ctd3JhcFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tYW51YWwtY2xlYXJcIiBjbGFzcz1cImJ0biBidG4tc21cIj5cdTMwNTlcdTMwNzlcdTMwNjZcdTkwMUFcdTVFMzhcdTMwNkJcdTYyM0JcdTMwNTk8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbWFudWFsLWZpbGxcIiBjbGFzcz1cImJ0biBidG4tc20gYnRuLXRlYWxcIj5cdTMwRTlcdTMwRjNcdTMwQzBcdTMwRTBcdTMwNjdcdTRFMDBcdTYyRUNcdTkxNERcdTdGNkU8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJldmVudC1jaGlwc1wiIHN0eWxlPVwibWFyZ2luLWJvdHRvbToxMHB4O1wiPlxuICAgICAgICAgICR7ZXZlbnRzXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAoZSkgPT4gYDxidXR0b24gY2xhc3M9XCJldmVudC1jaGlwIGJydXNoLWNoaXAgJHt0aGlzLnNlbGVjdGVkQnJ1c2hJZCA9PT0gZS5pZCA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLWVpZD1cIiR7ZS5pZH1cIj5cbiAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImRpc3BsYXk6aW5saW5lLWJsb2NrO3dpZHRoOjEycHg7aGVpZ2h0OjEycHg7Ym9yZGVyLXJhZGl1czo0cHg7YmFja2dyb3VuZDoke2UuY29sb3J9O2JvcmRlcjoxcHggc29saWQgIzRhMmQxYTtcIj48L3NwYW4+XG4gICAgICAgICAgICAgICAgJHt0aGlzLmVzY2FwZUh0bWwoZS5uYW1lKX1cbiAgICAgICAgICAgICAgPC9idXR0b24+YFxuICAgICAgICAgICAgKVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpbGUtZWRpdG9yLWdyaWRcIj5cbiAgICAgICAgICAke0FycmF5LmZyb20oeyBsZW5ndGg6IHNldHRpbmdzLnRpbGVDb3VudCAtIDEgfSwgKF8sIGspID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGlkeCA9IGsgKyAxO1xuICAgICAgICAgICAgY29uc3QgZXZJZCA9IHNldHRpbmdzLnRpbGVBc3NpZ25tZW50c1tpZHhdIHx8ICdub3JtYWwnO1xuICAgICAgICAgICAgY29uc3QgZXYgPSBldmVudHNNYXAuZ2V0KGV2SWQpIHx8IGV2ZW50c01hcC5nZXQoJ25vcm1hbCcpITtcbiAgICAgICAgICAgIHJldHVybiBgPGJ1dHRvbiBjbGFzcz1cInRpbGUtY2VsbC1idG5cIiBkYXRhLXRpZHg9XCIke2lkeH1cIiBzdHlsZT1cIi0tdGlsZS1hY2NlbnQ6JHtldi5jb2xvcn07XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aWxlLWNlbGwtbnVtXCI+JHtpZHh9XHUzMERFXHUzMEI5XHU3NkVFPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aWxlLWNlbGwtbmFtZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGV2Lm5hbWUpfTwvZGl2PlxuICAgICAgICAgICAgPC9idXR0b24+YDtcbiAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBwYW5lbC5xdWVyeVNlbGVjdG9yQWxsKCcuYnJ1c2gtY2hpcCcpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkQnJ1c2hJZCA9IChidG4gYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQuZWlkITtcbiAgICAgICAgICB0aGlzLnJlbmRlclNldHVwKCk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHBhbmVsLnF1ZXJ5U2VsZWN0b3JBbGwoJy50aWxlLWNlbGwtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcigoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LnRpZHgpO1xuICAgICAgICAgIHNldHRpbmdzLnRpbGVBc3NpZ25tZW50c1tpZHhdID0gdGhpcy5zZWxlY3RlZEJydXNoSWQ7XG4gICAgICAgICAgdGhpcy5lbmdpbmUudXBkYXRlU2V0dGluZ3MoeyAuLi5zZXR0aW5ncyB9KTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgcGFuZWwucXVlcnlTZWxlY3RvcignI2J0bi1tYW51YWwtY2xlYXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHNldHRpbmdzLnRpbGVBc3NpZ25tZW50cyA9IHt9O1xuICAgICAgICB0aGlzLmVuZ2luZS51cGRhdGVTZXR0aW5ncyh7IC4uLnNldHRpbmdzIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHBhbmVsLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbWFudWFsLWZpbGwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHNldHRpbmdzLnRpbGVBc3NpZ25tZW50cyA9IGdlbmVyYXRlUmFuZG9tQXNzaWdubWVudHMoXG4gICAgICAgICAgc2V0dGluZ3MudGlsZUNvdW50LFxuICAgICAgICAgIHNldHRpbmdzLmVuYWJsZWRFdmVudElkcyxcbiAgICAgICAgICBzZXR0aW5ncy5yYW5kb21FdmVudFJhdGlvXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuZW5naW5lLnVwZGF0ZVNldHRpbmdzKHsgLi4uc2V0dGluZ3MgfSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckV2ZW50c1RhYihjb250YWluZXI6IEhUTUxFbGVtZW50LCBfc2V0dGluZ3M6IEdhbWVTZXR0aW5ncyk6IHZvaWQge1xuICAgIGNvbnN0IGV2ZW50cyA9IHRoaXMuZW5naW5lLmdldEV2ZW50cygpO1xuICAgIGNvbnN0IG5lZWRzVmFsdWUgPSBbJ21vdmVfZm9yd2FyZCcsICdtb3ZlX2JhY2snLCAncG9pbnRzJ10uaW5jbHVkZXModGhpcy5uZXdFdlR5cGUpO1xuXG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWNhcmRcIj5cbiAgICAgICAgPGgzPlx1NjVCMFx1MzA1N1x1MzA0NFx1NTNDQ1x1NTE2RFx1MzA2RVx1OTgwNVx1NzZFRVx1MzA5Mlx1NEY1Q1x1NjIxMDwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyb3ctd3JhcFwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTo4cHg7XCI+XG4gICAgICAgICAgPGlucHV0IGlkPVwiZXYtbmFtZVwiIGNsYXNzPVwiaW5wdXQtYm94XCIgdHlwZT1cInRleHRcIiBtYXhsZW5ndGg9XCIxNlwiIHBsYWNlaG9sZGVyPVwiXHU5ODA1XHU3NkVFXHU1NDBEXHVGRjA4XHU0RjhCXHVGRjFBXHUzMEVGXHUzMEZDXHUzMEQ3XHVGRjAxNFx1MzBERVx1MzBCOVx1OTAzMlx1MzA4MFx1RkYwOVwiIHZhbHVlPVwiJHt0aGlzLmVzY2FwZUF0dHIodGhpcy5uZXdFdk5hbWUpfVwiIHN0eWxlPVwiZmxleDoxO21pbi13aWR0aDoxOTBweDtcIj5cbiAgICAgICAgICA8c2VsZWN0IGlkPVwiZXYtdHlwZVwiIGNsYXNzPVwic2VsZWN0LWJveFwiPlxuICAgICAgICAgICAgPG9wdGlvbiB2YWx1ZT1cIm1vdmVfZm9yd2FyZFwiICR7dGhpcy5uZXdFdlR5cGUgPT09ICdtb3ZlX2ZvcndhcmQnID8gJ3NlbGVjdGVkJyA6ICcnfT5cdTMwMDdcdTMwREVcdTMwQjlcdTkwMzJcdTMwODA8L29wdGlvbj5cbiAgICAgICAgICAgIDxvcHRpb24gdmFsdWU9XCJtb3ZlX2JhY2tcIiAke3RoaXMubmV3RXZUeXBlID09PSAnbW92ZV9iYWNrJyA/ICdzZWxlY3RlZCcgOiAnJ30+XHUzMDA3XHUzMERFXHUzMEI5XHU2MjNCXHUzMDhCPC9vcHRpb24+XG4gICAgICAgICAgICA8b3B0aW9uIHZhbHVlPVwic2tpcF90dXJuXCIgJHt0aGlzLm5ld0V2VHlwZSA9PT0gJ3NraXBfdHVybicgPyAnc2VsZWN0ZWQnIDogJyd9PjFcdTU2REVcdTRGMTFcdTMwN0Y8L29wdGlvbj5cbiAgICAgICAgICAgIDxvcHRpb24gdmFsdWU9XCJyb2xsX2FnYWluXCIgJHt0aGlzLm5ld0V2VHlwZSA9PT0gJ3JvbGxfYWdhaW4nID8gJ3NlbGVjdGVkJyA6ICcnfT5cdTMwODJcdTMwNDYxXHU1NkRFXHUzMEI1XHUzMEE0XHUzMEIzXHUzMEVEPC9vcHRpb24+XG4gICAgICAgICAgICA8b3B0aW9uIHZhbHVlPVwicG9pbnRzXCIgJHt0aGlzLm5ld0V2VHlwZSA9PT0gJ3BvaW50cycgPyAnc2VsZWN0ZWQnIDogJyd9Plx1MzBERFx1MzBBNFx1MzBGM1x1MzBDOFx1NTg5N1x1NkUxQlx1RkYwOCsvLVx1RkYwOTwvb3B0aW9uPlxuICAgICAgICAgICAgPG9wdGlvbiB2YWx1ZT1cImJhY2tfdG9fc3RhcnRcIiAke3RoaXMubmV3RXZUeXBlID09PSAnYmFja190b19zdGFydCcgPyAnc2VsZWN0ZWQnIDogJyd9Plx1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOFx1MzA2Qlx1NjIzQlx1MzA4Qjwvb3B0aW9uPlxuICAgICAgICAgICAgPG9wdGlvbiB2YWx1ZT1cImZsYXZvclwiICR7dGhpcy5uZXdFdlR5cGUgPT09ICdmbGF2b3InID8gJ3NlbGVjdGVkJyA6ICcnfT5cdTMwRDVcdTMwRUFcdTMwRkNcdTMwQTRcdTMwRDlcdTMwRjNcdTMwQzhcdUZGMDhcdTMwRTFcdTMwQzNcdTMwQkJcdTMwRkNcdTMwQjhcdTMwNkVcdTMwN0ZcdUZGMDk8L29wdGlvbj5cbiAgICAgICAgICA8L3NlbGVjdD5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgbmVlZHNWYWx1ZVxuICAgICAgICAgICAgICA/IGA8aW5wdXQgaWQ9XCJldi12YWx1ZVwiIGNsYXNzPVwiaW5wdXQtYm94XCIgdHlwZT1cIm51bWJlclwiIG1pbj1cIiR7dGhpcy5uZXdFdlR5cGUgPT09ICdwb2ludHMnID8gLTEwMDAgOiAxfVwiIG1heD1cIiR7dGhpcy5uZXdFdlR5cGUgPT09ICdwb2ludHMnID8gMTAwMCA6IDIwfVwiIHZhbHVlPVwiJHt0aGlzLm5ld0V2VmFsdWV9XCIgc3R5bGU9XCJ3aWR0aDo5MHB4O1wiIHRpdGxlPVwiXHU2NTcwXHU1MDI0XCI+YFxuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICAgIDxpbnB1dCBpZD1cImV2LWljb25cIiBjbGFzcz1cImlucHV0LWJveFwiIHR5cGU9XCJ0ZXh0XCIgbWF4bGVuZ3RoPVwiMlwiIHZhbHVlPVwiJHt0aGlzLmVzY2FwZUF0dHIodGhpcy5uZXdFdkljb24pfVwiIHN0eWxlPVwid2lkdGg6NTJweDt0ZXh0LWFsaWduOmNlbnRlcjtcIiB0aXRsZT1cIlx1MzBERVx1MzBCOVx1ODg2OFx1NzkzQVx1NjU4N1x1NUI1N1wiPlxuICAgICAgICAgIDxpbnB1dCBpZD1cImV2LWNvbG9yXCIgdHlwZT1cImNvbG9yXCIgdmFsdWU9XCIke3RoaXMubmV3RXZDb2xvcn1cIiBzdHlsZT1cIndpZHRoOjQwcHg7aGVpZ2h0OjM2cHg7Ym9yZGVyOjJweCBzb2xpZCAjNGEyZDFhO2JvcmRlci1yYWRpdXM6OHB4O2N1cnNvcjpwb2ludGVyO1wiPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCI+XG4gICAgICAgICAgPGlucHV0IGlkPVwiZXYtZGVzY1wiIGNsYXNzPVwiaW5wdXQtYm94XCIgdHlwZT1cInRleHRcIiBtYXhsZW5ndGg9XCI1MFwiIHBsYWNlaG9sZGVyPVwiXHUzMEE0XHUzMEQ5XHUzMEYzXHUzMEM4XHU3NjdBXHU3NTFGXHU2NjQyXHUzMDZFXHUzMEUxXHUzMEMzXHUzMEJCXHUzMEZDXHUzMEI4XHVGRjA4XHU0RUZCXHU2MTBGXHVGRjA5XCIgdmFsdWU9XCIke3RoaXMuZXNjYXBlQXR0cih0aGlzLm5ld0V2RGVzYyl9XCIgc3R5bGU9XCJmbGV4OjE7bWluLXdpZHRoOjIyMHB4O1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYWRkLWV2ZW50XCIgY2xhc3M9XCJidG4gYnRuLXRlYWxcIj5cdUZGMEIgXHU5ODA1XHU3NkVFXHUzMDkyXHU4RkZEXHU1MkEwPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICAke3RoaXMuZXZlbnRGb3JtRXJyb3IgPyBgPGRpdiBjbGFzcz1cInZhbGlkYXRpb24tbXNnXCIgc3R5bGU9XCJtYXJnaW4tdG9wOjZweDtcIj4ke3RoaXMuZXNjYXBlSHRtbCh0aGlzLmV2ZW50Rm9ybUVycm9yKX08L2Rpdj5gIDogJyd9XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICA8aDM+XHU3NjdCXHU5MzMyXHU2RTA4XHUzMDdGXHUzMDZFXHU1M0NDXHU1MTZEXHU5ODA1XHU3NkVFXHU0RTAwXHU4OUE3XHVGRjA4JHtldmVudHMubGVuZ3RofVx1NEVGNlx1RkYwOTwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGF5ZXJzLWdyaWRcIj5cbiAgICAgICAgICAke2V2ZW50c1xuICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgKGUpID0+IGA8ZGl2IGNsYXNzPVwicGxheWVyLWVkaXQtY2FyZCBldmVudC1saXN0LWNhcmRcIiBzdHlsZT1cIi0tZXYtYWNjZW50OiR7ZS5jb2xvcn07XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cIndpZHRoOjM0cHg7aGVpZ2h0OjM0cHg7Ym9yZGVyLXJhZGl1czoxMHB4O2JhY2tncm91bmQ6JHtlLmNvbG9yfTtjb2xvcjojZmZmO2ZvbnQtd2VpZ2h0OjgwMDtkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpjZW50ZXI7ZmxleC1zaHJpbms6MDt0ZXh0LXNoYWRvdzowIDFweCAycHggcmdiYSgwLDAsMCwwLjQpO2JvcmRlcjoxLjVweCBzb2xpZCByZ2JhKDc0LDQ1LDI2LDAuMjgpO1wiPlxuICAgICAgICAgICAgICAgICAgJHt0aGlzLmVzY2FwZUh0bWwoZS5pY29uKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZmxleDoxO21pbi13aWR0aDowO1wiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2ZvbnQtd2VpZ2h0OjgwMDtcIj4ke3RoaXMuZXNjYXBlSHRtbChlLm5hbWUpfTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2NvbG9yOiM2ZTU1NDQ7XCI+JHt0aGlzLmVzY2FwZUh0bWwoZS5kZXNjcmlwdGlvbil9PC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICAgICFlLmlzQnVpbHRpblxuICAgICAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zbSBidG4tZGVsLWV2XCIgZGF0YS1kZWwtaWQ9XCIke2UuaWR9XCIgc3R5bGU9XCJwYWRkaW5nOjRweCA4cHg7XCI+XHU1MjRBXHU5NjY0PC9idXR0b24+YFxuICAgICAgICAgICAgICAgICAgICA6ICc8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMHB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjojNmU1NTQ0O1wiPlx1NkExOVx1NkU5Njwvc3Bhbj4nXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgICApXG4gICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IG5hbWVFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjZXYtbmFtZScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3QgZGVzY0VsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNldi1kZXNjJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBjb25zdCB0eXBlRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2V2LXR5cGUnKSBhcyBIVE1MU2VsZWN0RWxlbWVudDtcbiAgICBjb25zdCB2YWxFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjZXYtdmFsdWUnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBjb25zdCBpY29uRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2V2LWljb24nKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIGNvbnN0IGNvbG9yRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2V2LWNvbG9yJykgYXMgSFRNTElucHV0RWxlbWVudDtcblxuICAgIG5hbWVFbC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMubmV3RXZOYW1lID0gbmFtZUVsLnZhbHVlO1xuICAgIH0pO1xuICAgIGRlc2NFbC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMubmV3RXZEZXNjID0gZGVzY0VsLnZhbHVlO1xuICAgIH0pO1xuICAgIHR5cGVFbC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCAoKSA9PiB7XG4gICAgICB0aGlzLm5ld0V2VHlwZSA9IHR5cGVFbC52YWx1ZSBhcyBFdmVudEVmZmVjdFR5cGU7XG4gICAgICB0aGlzLm5ld0V2VmFsdWUgPSB0aGlzLm5ld0V2VHlwZSA9PT0gJ3BvaW50cycgPyAyMDAgOiAyO1xuICAgICAgdGhpcy5yZW5kZXJTZXR1cCgpO1xuICAgIH0pO1xuICAgIHZhbEVsPy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMubmV3RXZWYWx1ZSA9IE51bWJlcih2YWxFbC52YWx1ZSkgfHwgMDtcbiAgICB9KTtcbiAgICBpY29uRWwuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLm5ld0V2SWNvbiA9IGljb25FbC52YWx1ZTtcbiAgICB9KTtcbiAgICBjb2xvckVsLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5uZXdFdkNvbG9yID0gY29sb3JFbC52YWx1ZTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjYnRuLWFkZC1ldmVudCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IHRyaW1tZWQgPSB0aGlzLm5ld0V2TmFtZS50cmltKCk7XG4gICAgICBpZiAoIXRyaW1tZWQpIHtcbiAgICAgICAgdGhpcy5ldmVudEZvcm1FcnJvciA9ICdcdTk4MDVcdTc2RUVcdTU0MERcdTMwOTJcdTUxNjVcdTUyOUJcdTMwNTdcdTMwNjZcdTMwNEZcdTMwNjBcdTMwNTVcdTMwNDRcdTMwMDInO1xuICAgICAgICB0aGlzLnJlbmRlclNldHVwKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZXZlbnRGb3JtRXJyb3IgPSAnJztcbiAgICAgIGNvbnN0IG5ld0V2OiBUaWxlRXZlbnREZWYgPSB7XG4gICAgICAgIGlkOiBgY3VzdG9tXyR7RGF0ZS5ub3coKS50b1N0cmluZygzNil9YCxcbiAgICAgICAgbmFtZTogdHJpbW1lZCxcbiAgICAgICAgZGVzY3JpcHRpb246IHRoaXMubmV3RXZEZXNjLnRyaW0oKSB8fCBgJHt0cmltbWVkfSBcdTMwNENcdTc2N0FcdTUyRDVcdUZGMDFgLFxuICAgICAgICBlZmZlY3RUeXBlOiB0aGlzLm5ld0V2VHlwZSxcbiAgICAgICAgdmFsdWU6IHRoaXMubmV3RXZWYWx1ZSxcbiAgICAgICAgY29sb3I6IHRoaXMubmV3RXZDb2xvcixcbiAgICAgICAgaWNvbjogdGhpcy5uZXdFdkljb24udHJpbSgpIHx8ICdcdTI2MDUnLFxuICAgICAgICBpc0J1aWx0aW46IGZhbHNlLFxuICAgICAgfTtcbiAgICAgIHRoaXMubmV3RXZOYW1lID0gJyc7XG4gICAgICB0aGlzLm5ld0V2RGVzYyA9ICcnO1xuICAgICAgYXVkaW8ucGxheSgnZ29vZCcpO1xuICAgICAgdGhpcy5lbmdpbmUuYWRkQ3VzdG9tRXZlbnQobmV3RXYpO1xuICAgICAgdm9pZCBzYXZlQ3VzdG9tRXZlbnRzKHRoaXMuZW5naW5lLmdldEV2ZW50cygpKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCcuYnRuLWRlbC1ldicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBjb25zdCBpZCA9IChidG4gYXMgSFRNTEVsZW1lbnQpLmRhdGFzZXQuZGVsSWQhO1xuICAgICAgICB0aGlzLmVuZ2luZS5yZW1vdmVDdXN0b21FdmVudChpZCk7XG4gICAgICAgIHZvaWQgc2F2ZUN1c3RvbUV2ZW50cyh0aGlzLmVuZ2luZS5nZXRFdmVudHMoKSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkluR2FtZU1vZGFsKG1vZGFsOiAnam9pbicgfCAnc2V0dGluZ3MnKTogdm9pZCB7XG4gICAgaWYgKG1vZGFsID09PSAnam9pbicpIHtcbiAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmVuZ2luZS5nZXRQbGF5ZXJzKCkubGVuZ3RoO1xuICAgICAgaWYgKCF0aGlzLmpvaW5EcmFmdCkge1xuICAgICAgICB0aGlzLmpvaW5EcmFmdCA9IGNyZWF0ZVBsYXllckNvbmZpZyhuZXh0SWR4KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuam9pbkZvcm1FcnJvciA9ICcnO1xuICAgIH1cbiAgICB0aGlzLmluR2FtZU1vZGFsID0gbW9kYWw7XG4gICAgdGhpcy5lbmdpbmUucGF1c2UoKTtcbiAgICB0aGlzLnJlbmRlclBsYXlpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xvc2VJbkdhbWVNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmluR2FtZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLmpvaW5Gb3JtRXJyb3IgPSAnJztcbiAgICB0aGlzLmVuZ2luZS5yZXN1bWUoKTtcbiAgICB0aGlzLnJlbmRlclBsYXlpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGxheWluZygpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmVuZ2luZS5nZXRBY3RpdmVQbGF5ZXIoKTtcbiAgICBjb25zdCBzZXR0aW5ncyA9IHRoaXMuZW5naW5lLmdldFNldHRpbmdzKCk7XG4gICAgY29uc3QgcGxheWVycyA9IHRoaXMuZW5naW5lLmdldFBsYXllcnMoKTtcbiAgICBjb25zdCBwaGFzZSA9IHRoaXMuZW5naW5lLmdldFR1cm5QaGFzZSgpO1xuICAgIGNvbnN0IGJhbm5lciA9IHRoaXMuZW5naW5lLmdldEJhbm5lcigpO1xuICAgIGNvbnN0IGF1dG9Nb2RlID0gdGhpcy5lbmdpbmUuZ2V0QXV0b1JvbGxNb2RlKCk7XG4gICAgY29uc3QgY2FtTW9kZSA9IHRoaXMuc2NlbmUzZC5nZXRDYW1lcmFNb2RlKCk7XG4gICAgY29uc3QgbGFzdFJvbGwgPSB0aGlzLmVuZ2luZS5nZXRMYXN0Um9sbCgpO1xuICAgIGNvbnN0IGZpbmlzaGVkQ291bnQgPSB0aGlzLmVuZ2luZS5nZXRGaW5pc2hlZENvdW50KCk7XG4gICAgY29uc3QgcmVtQ2F0Y2hVcCA9IHRoaXMuZW5naW5lLmdldFJlbWFpbmluZ0NhdGNoVXBSb2xscyhhY3RpdmUpO1xuICAgIGNvbnN0IGlzQnVyc3QgPSB0aGlzLmVuZ2luZS5pc0NhdGNoVXBCdXJzdEFjdGl2ZSgpO1xuXG4gICAgY29uc3Qgc29ydGVkUGxheWVycyA9IFsuLi5wbGF5ZXJzXS5zb3J0KChhLCBiKSA9PiB7XG4gICAgICBpZiAoYS5maW5pc2hlZCAmJiBiLmZpbmlzaGVkKSByZXR1cm4gKGEucmFuayB8fCA5OTkpIC0gKGIucmFuayB8fCA5OTkpO1xuICAgICAgaWYgKGEuZmluaXNoZWQpIHJldHVybiAtMTtcbiAgICAgIGlmIChiLmZpbmlzaGVkKSByZXR1cm4gMTtcbiAgICAgIGlmIChiLnBvc2l0aW9uICE9PSBhLnBvc2l0aW9uKSByZXR1cm4gYi5wb3NpdGlvbiAtIGEucG9zaXRpb247XG4gICAgICByZXR1cm4gYS5pbmRleCAtIGIuaW5kZXg7XG4gICAgfSk7XG5cbiAgICBjb25zdCBjYW5Sb2xsID0gcGhhc2UgPT09ICd3YWl0aW5nX3JvbGwnICYmICF0aGlzLmluR2FtZU1vZGFsICYmICFpc0J1cnN0O1xuICAgIGNvbnN0IGF1dG9MYWJlbCA9IGF1dG9Nb2RlID09PSAnb2ZmJyA/ICdcdTMwQUFcdTMwRkNcdTMwQzg6IE9GRicgOiBhdXRvTW9kZSA9PT0gJ25vcm1hbCcgPyAnXHUzMEFBXHUzMEZDXHUzMEM4OiBcdTkwMUFcdTVFMzgnIDogJ1x1MzBBQVx1MzBGQ1x1MzBDODogXHU5QUQ4XHU5MDFGJztcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYWN0aXZlLXBsYXllci1jYXJkIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgJHthY3RpdmUgPyB0aGlzLnJlbmRlckF2YXRhckh0bWwoYWN0aXZlLCA0NikgOiAnJ31cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGxheWVyLW1ldGFcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwbGF5ZXItdHVybi1sYWJlbFwiPlx1MzBCRlx1MzBGQ1x1MzBGMyAke3RoaXMuZW5naW5lLmdldFR1cm5Db3VudCgpfSBcdTMwRkIgXHUzMEI0XHUzMEZDXHUzMEVCXHU2RTA4ICR7ZmluaXNoZWRDb3VudH0vJHtwbGF5ZXJzLmxlbmd0aH1cdTRFQkE8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwbGF5ZXItbmFtZS1yb3dcIj4ke2FjdGl2ZSA/IHRoaXMuZXNjYXBlSHRtbChhY3RpdmUubmFtZSkgOiAnJ308L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwbGF5ZXItc3RhdHMtcm93XCI+XG4gICAgICAgICAgICAgIDxzcGFuPlx1RDgzRFx1RENDRCAke2FjdGl2ZT8ucG9zaXRpb24gPz8gMH0gLyAke3NldHRpbmdzLnRpbGVDb3VudH1cdTMwREVcdTMwQjk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuPlx1MkI1MCAke2FjdGl2ZT8ucG9pbnRzID8/IDB9IHB0PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5cdUQ4M0NcdURGQUYgXHUzMEQ0XHUzMEMzXHUzMEJGXHUzMEVBOiR7c2V0dGluZ3MuZXhhY3RHb2FsID8gJ09OJyA6ICdPRkYnfTwvc3Bhbj5cbiAgICAgICAgICAgICAgJHtyZW1DYXRjaFVwID4gMCA/IGA8c3BhbiBjbGFzcz1cImNhdGNodXAtcGlsbFwiPlx1MjZBMSBcdThGRkRcdTMwNDRcdTMwNjRcdTMwNERcdTZCOEIke3JlbUNhdGNoVXB9XHU1NkRFPC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWNvbnRyb2xzIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1jYW0tbW9kZVwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPiR7Y2FtTW9kZSA9PT0gJ2ZvbGxvdycgPyAnXHVEODNDXHVERkE1IFx1ODk5Nlx1NzBCOTogXHU4RkZEXHU1RjkzJyA6ICdcdUQ4M0RcdURERkFcdUZFMEYgXHU4OTk2XHU3MEI5OiBcdTUxNjhcdTRGNTMnfTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tYXV0by1yb2xsXCIgY2xhc3M9XCJidG4gYnRuLXNtICR7YXV0b01vZGUgIT09ICdvZmYnID8gJ2J0bi10ZWFsJyA6ICcnfVwiPlx1MjZBMSAke2F1dG9MYWJlbH08L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW11dGVcIiBjbGFzcz1cImJ0biBidG4tc21cIj4ke2F1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcgXHU2RDg4XHU5N0YzJyA6ICdcdUQ4M0RcdUREMEEgXHU5N0YzXHUzMDQyXHUzMDhBJ308L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXRvZ2dsZS1yYW5rc1wiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPiR7dGhpcy5zaG93UmFua0RyYXdlciA/ICdcdTk4MDZcdTRGNERcdTg4NjhcdTMwOTJcdTk1ODlcdTMwNThcdTMwOEInIDogJ1x1RDgzQ1x1REZDNiBcdTk4MDZcdTRGNERcdTg4NjgnfTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tbWlkZ2FtZS1qb2luXCIgY2xhc3M9XCJidG4gYnRuLXNtIGJ0bi10ZWFsXCIgJHtwbGF5ZXJzLmxlbmd0aCA+PSAxMDAgPyAnZGlzYWJsZWQnIDogJyd9Plx1Mjc5NSBcdTkwMTRcdTRFMkRcdTUzQzJcdTUyQTA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW9wZW4tc2V0dXBcIiBjbGFzcz1cImJ0biBidG4tc21cIj5cdTI2OTlcdUZFMEYgXHU4QTJEXHU1QjlBPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgICR7XG4gICAgICAgIGJhbm5lclxuICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJodWQtYmFubmVyLXdyYXBcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImV2ZW50LWJhbm5lciAke2Jhbm5lci50b25lfVwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJldmVudC1iYW5uZXItdGl0bGVcIj4ke3RoaXMuZXNjYXBlSHRtbChiYW5uZXIudGl0bGUpfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJldmVudC1iYW5uZXItZGVzY1wiPiR7dGhpcy5lc2NhcGVIdG1sKGJhbm5lci5kZXNjKX08L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5gXG4gICAgICAgICAgOiAnJ1xuICAgICAgfVxuXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLW1pZGRsZVwiPlxuICAgICAgICAke1xuICAgICAgICAgIHRoaXMuc2hvd1JhbmtEcmF3ZXJcbiAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJyYW5rLWRyYXdlciBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyYW5rLWRyYXdlci1oZWFkXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj5cdUQ4M0NcdURGQzYgXHU5ODA2XHU0RjREXHUzMEZCXHU5MDMyXHU4ODRDXHU3MkI2XHU2Q0MxPC9zcGFuPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojNmU1NTQ0O1wiPiR7cGxheWVycy5sZW5ndGh9XHU0RUJBPC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyYW5rLWxpc3RcIj5cbiAgICAgICAgICAgICAgICAgICR7c29ydGVkUGxheWVyc1xuICAgICAgICAgICAgICAgICAgICAubWFwKChwKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgICAgY29uc3QgaXNDdXIgPSBhY3RpdmUgJiYgcC5pbmRleCA9PT0gYWN0aXZlLmluZGV4O1xuICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHBDYXRjaFVwID0gdGhpcy5lbmdpbmUuZ2V0UmVtYWluaW5nQ2F0Y2hVcFJvbGxzKHApO1xuICAgICAgICAgICAgICAgICAgICAgIHJldHVybiBgPGRpdiBjbGFzcz1cInJhbmstaXRlbSAke2lzQ3VyID8gJ2FjdGl2ZScgOiAnJ30gJHtwLmZpbmlzaGVkID8gJ2ZpbmlzaGVkJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyYW5rLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3AuY29sb3J9O1wiPjwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmFuay1uYW1lXCI+JHtwLmZpbmlzaGVkID8gYCR7cC5yYW5rfVx1NEY0RCBgIDogJyd9JHt0aGlzLmVzY2FwZUh0bWwocC5uYW1lKX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgICAgICAke3BDYXRjaFVwID4gMCA/IGA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMHB4O2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjojMTk3YzY5O1wiPlx1OEZGRCR7cENhdGNoVXB9PC9zcGFuPmAgOiAnJ31cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmFuay1wb3NcIj4ke3AuZmluaXNoZWQgPyBgJHtwLnBvaW50c31wdGAgOiBgJHtwLnBvc2l0aW9ufVx1MzBERVx1MzBCOWB9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PmA7XG4gICAgICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+YFxuICAgICAgICAgICAgOiAnJ1xuICAgICAgICB9XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ib3R0b21cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvbGwtZG9jayBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkaWNlLXJlYWRvdXQgJHtwaGFzZSA9PT0gJ3JvbGxpbmdfZGljZScgPyAncm9sbGluZycgOiAnJ31cIj5cbiAgICAgICAgICAgIDxzcGFuPlx1NTFGQVx1NzZFRTwvc3Bhbj5cbiAgICAgICAgICAgIDxzdHJvbmc+JHtwaGFzZSA9PT0gJ3JvbGxpbmdfZGljZScgPyAnPycgOiAobGFzdFJvbGwgPz8gJy0nKX08L3N0cm9uZz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXJvbGwtZGljZVwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5IGJ0bi1sZ1wiICR7Y2FuUm9sbCA/ICcnIDogJ2Rpc2FibGVkJ30+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc0J1cnN0XG4gICAgICAgICAgICAgICAgPyAnXHUyNkExIFx1OTAyM1x1N0Q5QVx1MzBFRFx1MzBGQ1x1MzBFQlx1NEUyRFx1MjAyNidcbiAgICAgICAgICAgICAgICA6IHBoYXNlID09PSAncm9sbGluZ19kaWNlJ1xuICAgICAgICAgICAgICAgICAgPyAnXHVEODNDXHVERkIyIFx1MzBCNVx1MzBBNFx1MzBCM1x1MzBFRFx1NTZERVx1OEVFMlx1NEUyRFx1MjAyNidcbiAgICAgICAgICAgICAgICAgIDogcmVtQ2F0Y2hVcCA+IDBcbiAgICAgICAgICAgICAgICAgICAgPyBgXHVEODNDXHVERkIyIFx1MzBCNVx1MzBBNFx1MzBCM1x1MzBFRFx1MzA5Mlx1NjMyRlx1MzA4Qlx1RkYwOFx1NkI4QiR7cmVtQ2F0Y2hVcH1cdTU2REVcdUZGMDlgXG4gICAgICAgICAgICAgICAgICAgIDogJ1x1RDgzQ1x1REZCMiBcdTMwQjVcdTMwQTRcdTMwQjNcdTMwRURcdTMwOTJcdTYzMkZcdTMwOEInXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIHJlbUNhdGNoVXAgPiAxICYmIGNhblJvbGxcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1jYXRjaHVwLWJ1cnN0XCIgY2xhc3M9XCJidG4gYnRuLXRlYWwgYnRuLWxnXCI+XHUyM0U5IFx1OTAyM1x1N0Q5QVx1MzA2N1x1OEZGRFx1MzA0NFx1MzA2NFx1MzA0RiAoJHtyZW1DYXRjaFVwfVx1NTZERSk8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgICAgJHtcbiAgICAgICAgICAgIGZpbmlzaGVkQ291bnQgPiAwXG4gICAgICAgICAgICAgID8gJzxidXR0b24gaWQ9XCJidG4tZmluaXNoLWVhcmx5XCIgY2xhc3M9XCJidG4gYnRuLWdvbGRcIj5cdUQ4M0NcdURGQzYgXHU3RDUwXHU2NzlDXHUzMDkyXHU4OThCXHUzMDhCPC9idXR0b24+J1xuICAgICAgICAgICAgICA6ICcnXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuXG4gICAgICAke3RoaXMuaW5HYW1lTW9kYWwgPT09ICdqb2luJyA/IHRoaXMucmVuZGVyTWlkR2FtZUpvaW5Nb2RhbEh0bWwoKSA6ICcnfVxuICAgICAgJHt0aGlzLmluR2FtZU1vZGFsID09PSAnc2V0dGluZ3MnID8gdGhpcy5yZW5kZXJJbkdhbWVTZXR0aW5nc01vZGFsSHRtbCgpIDogJyd9XG4gICAgYDtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJvbGwtZGljZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmVuZ2luZS5yb2xsRGljZSgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNhdGNodXAtYnVyc3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnRDYXRjaFVwQnVyc3QoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jYW0tbW9kZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBjb25zdCBuZXh0ID0gdGhpcy5zY2VuZTNkLmdldENhbWVyYU1vZGUoKSA9PT0gJ2ZvbGxvdycgPyAnb3ZlcnZpZXcnIDogJ2ZvbGxvdyc7XG4gICAgICB0aGlzLnNjZW5lM2Quc2V0Q2FtZXJhTW9kZShuZXh0KTtcbiAgICAgIHRoaXMucmVuZGVyUGxheWluZygpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWF1dG8tcm9sbCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmdpbmUuY3ljbGVBdXRvUm9sbE1vZGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMucmVuZGVyUGxheWluZygpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXRvZ2dsZS1yYW5rcycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNob3dSYW5rRHJhd2VyID0gIXRoaXMuc2hvd1JhbmtEcmF3ZXI7XG4gICAgICB0aGlzLnJlbmRlclBsYXlpbmcoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1taWRnYW1lLWpvaW4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5vcGVuSW5HYW1lTW9kYWwoJ2pvaW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1vcGVuLXNldHVwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub3BlbkluR2FtZU1vZGFsKCdzZXR0aW5ncycpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWZpbmlzaC1lYXJseScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmVuZ2luZS5maW5pc2hFYXJseUFuZFNob3dSZXN1bHRzKCk7XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5pbkdhbWVNb2RhbCA9PT0gJ2pvaW4nKSB7XG4gICAgICB0aGlzLmJpbmRNaWRHYW1lSm9pbk1vZGFsKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmluR2FtZU1vZGFsID09PSAnc2V0dGluZ3MnKSB7XG4gICAgICB0aGlzLmJpbmRJbkdhbWVTZXR0aW5nc01vZGFsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNaWRHYW1lSm9pbk1vZGFsSHRtbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IHBsYXllcnMgPSB0aGlzLmVuZ2luZS5nZXRQbGF5ZXJzKCk7XG4gICAgY29uc3Qgc2V0dGluZ3MgPSB0aGlzLmVuZ2luZS5nZXRTZXR0aW5ncygpO1xuICAgIGNvbnN0IGRyYWZ0ID0gdGhpcy5qb2luRHJhZnQgfHwgY3JlYXRlUGxheWVyQ29uZmlnKHBsYXllcnMubGVuZ3RoKTtcbiAgICBjb25zdCBzdWdnZXN0ZWQgPSB0aGlzLmVuZ2luZS5nZXRTdWdnZXN0ZWRKb2luUG9zaXRpb25zKCk7XG4gICAgY29uc3QgbWF4VHVybnMgPSB0aGlzLmVuZ2luZS5nZXRNYXhDdXJyZW50VHVybnMoKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIiBpZD1cIm1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zaGVsbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+XHUyNzk1IFx1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1RkYwOFx1MzBEN1x1MzBFQ1x1MzBBNFx1MzBFNFx1MzBGQ1x1OEZGRFx1NTJBMFx1RkYwOTwvaDM+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLW1vZGFsLWNsb3NlXCIgY2xhc3M9XCJidG4gYnRuLXNtXCI+XHUyNzE1IFx1OTU4OVx1MzA1OFx1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1ib2R5XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1jYXJkXCI+XG4gICAgICAgICAgICAgIDxoMz4xLiBcdTUzQzJcdTUyQTBcdTgwMDVcdTMwNkVcdTMwRDdcdTMwRURcdTMwRDVcdTMwQTNcdTMwRkNcdTMwRUI8L2gzPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGxheWVyLWVkaXQtY2FyZFwiIHN0eWxlPVwibWFyZ2luLXRvcDowO1wiPlxuICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJBdmF0YXJIdG1sKGRyYWZ0LCA0OCl9XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBsYXllci1lZGl0LWZpZWxkc1wiPlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCIgc3R5bGU9XCJnYXA6NnB4O1wiPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjojNmU1NTQ0O1wiPiMke3BsYXllcnMubGVuZ3RoICsgMX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICAgIDxpbnB1dCBpZD1cImpvaW4tbmFtZS1pbnB1dFwiIGNsYXNzPVwiaW5wdXQtYm94ICR7dGhpcy5qb2luRm9ybUVycm9yID8gJ2ludmFsaWQnIDogJyd9XCIgdHlwZT1cInRleHRcIiBtYXhsZW5ndGg9XCIyMFwiIHBsYWNlaG9sZGVyPVwiXHU1NDBEXHU1MjREXHVGRjA4XHU1RkM1XHU5ODA4XHVGRjA5XCIgdmFsdWU9XCIke3RoaXMuZXNjYXBlQXR0cihkcmFmdC5uYW1lKX1cIiBzdHlsZT1cImZsZXg6MTttaW4td2lkdGg6MTIwcHg7cGFkZGluZzo2cHggOXB4O2ZvbnQtc2l6ZToxM3B4O1wiPlxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWluaS10b29sc1wiPlxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiam9pbi1jb2xvci1idG5cIiBjbGFzcz1cImNvbG9yLXN3YXRjaFwiIHRpdGxlPVwiXHU4MjcyXHUzMDkyXHU1OTA5XHU2NkY0XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7ZHJhZnQuY29sb3J9O1wiPjwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICA8YnV0dG9uIGlkPVwiam9pbi1pY29uLWJ0blwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiIHN0eWxlPVwicGFkZGluZzozcHggN3B4O2ZvbnQtc2l6ZToxMXB4O1wiPlx1MzBBMlx1MzBBNFx1MzBCM1x1MzBGM1x1NTkwOVx1NjZGNDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgICAgICA8bGFiZWwgY2xhc3M9XCJmaWxlLWxhYmVsXCIgdGl0bGU9XCJcdTc1M0JcdTUwQ0ZcdTMwOTJcdTMwQTJcdTMwQzNcdTMwRDdcdTMwRURcdTMwRkNcdTMwQzlcIj5cbiAgICAgICAgICAgICAgICAgICAgICBcdUQ4M0RcdURDRjcgXHU3NTNCXHU1MENGXG4gICAgICAgICAgICAgICAgICAgICAgPGlucHV0IGlkPVwiam9pbi1maWxlLWlucHV0XCIgdHlwZT1cImZpbGVcIiBhY2NlcHQ9XCJpbWFnZS8qXCI+XG4gICAgICAgICAgICAgICAgICAgIDwvbGFiZWw+XG4gICAgICAgICAgICAgICAgICAgICR7ZHJhZnQuYXZhdGFyRGF0YVVybCA/ICc8YnV0dG9uIGlkPVwiam9pbi1jbGVhci1pbWdcIiBjbGFzcz1cImJ0biBidG4tc21cIiBzdHlsZT1cInBhZGRpbmc6M3B4IDZweDtmb250LXNpemU6MTFweDtcIj5cdTAwRDc8L2J1dHRvbj4nIDogJyd9XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICR7dGhpcy5qb2luRm9ybUVycm9yID8gYDxkaXYgY2xhc3M9XCJ2YWxpZGF0aW9uLW1zZ1wiIHN0eWxlPVwibWFyZ2luLXRvcDo2cHg7XCI+JHt0aGlzLmVzY2FwZUh0bWwodGhpcy5qb2luRm9ybUVycm9yKX08L2Rpdj5gIDogJyd9XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICAgICAgICA8aDM+Mi4gXHU5NThCXHU1OUNCXHU0RjREXHU3RjZFXHUzMDkyXHU5MDc4XHU2MjlFPC9oMz5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1ncmlkXCI+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1jYXJkIGpvaW4tcG9zLWNob2ljZSAke3RoaXMuam9pblBvc01vZGUgPT09ICdzdGFydCcgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1tb2RlPVwic3RhcnRcIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtY2FyZC10aXRsZVwiPlx1RDgzQ1x1REZDMSBcdTY3MDBcdTUyMURcdTMwNEJcdTMwODlcdUZGMDgwXHUzMERFXHUzMEI5XHU3NkVFXHVGRjA5PC9kaXY+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWNhcmQtc3ViXCI+XHUzMEI5XHUzMEJGXHUzMEZDXHUzMEM4XHU1NzMwXHU3MEI5XHUzMDRCXHUzMDg5XHU1MUZBXHU3NjdBXHUzMDU3XHUzMDdFXHUzMDU5PC9kaXY+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1jYXJkIGpvaW4tcG9zLWNob2ljZSAke3RoaXMuam9pblBvc01vZGUgPT09ICd0YWlsJyA/ICdzZWxlY3RlZCcgOiAnJ31cIiBkYXRhLW1vZGU9XCJ0YWlsXCI+XG4gICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hvaWNlLWNhcmQtdGl0bGVcIj5cdUQ4M0RcdURDMjIgXHU2NzAwXHU1RjhDXHU1QzNFXHUzMDZCXHU1NDA4XHUzMDhGXHUzMDVCXHUzMDhCXHVGRjA4JHtzdWdnZXN0ZWQudGFpbH1cdTMwREVcdTMwQjlcdTc2RUVcdUZGMDk8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtY2FyZC1zdWJcIj5cdTY3MkFcdTMwQjRcdTMwRkNcdTMwRUJcdTRFMkRcdTMwNkVcdTY3MDBcdTVGOENcdTVDM0VcdTMwNEJcdTMwODlcdTU0MDhcdTZENDFcdTMwNTdcdTMwN0VcdTMwNTk8L2Rpdj5cbiAgICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWNhcmQgam9pbi1wb3MtY2hvaWNlICR7dGhpcy5qb2luUG9zTW9kZSA9PT0gJ2F2ZXJhZ2UnID8gJ3NlbGVjdGVkJyA6ICcnfVwiIGRhdGEtbW9kZT1cImF2ZXJhZ2VcIj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtY2FyZC10aXRsZVwiPlx1RDgzRFx1RENDQSBcdTVFNzNcdTU3NDdcdTRGNERcdTdGNkVcdTMwNkJcdTU0MDhcdTMwOEZcdTMwNUJcdTMwOEJcdUZGMDgke3N1Z2dlc3RlZC5hdmVyYWdlfVx1MzBERVx1MzBCOVx1NzZFRVx1RkYwOTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNob2ljZS1jYXJkLXN1YlwiPlx1NzNGRVx1NTcyOFx1MzA2RVx1NUU3M1x1NTc0N1x1OTAzMlx1ODg0Q1x1MzBERVx1MzBCOVx1MzA0Qlx1MzA4OVx1NTQwOFx1NkQ0MVx1MzA1N1x1MzA3RVx1MzA1OTwvZGl2PlxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2VjdGlvbi1jYXJkXCIgc3R5bGU9XCJtYXJnaW4tYm90dG9tOjA7XCI+XG4gICAgICAgICAgICAgIDxoMz4zLiBcdTkwMTRcdTRFMkRcdTUzQzJcdTUyQTBcdTY2NDJcdTMwNkVcdTMwQzBcdTMwQTRcdTMwQjlcdTU2REVcdTY1NzBcdTU0MDhcdTMwOEZcdTMwNUI8L2gzPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9nZ2xlLXJvd1wiIHN0eWxlPVwicGFkZGluZzo0cHggMDtcIj5cbiAgICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZpZWxkLWxhYmVsXCI+XHVEODNDXHVERkIyIFx1NEVENlx1MzA2RVx1NTNDMlx1NTJBMFx1ODAwNVx1MzA2OFx1NTQwQ1x1MzA1OFx1NTZERVx1NjU3MFx1MzA2MFx1MzA1MVx1NjMyRlx1MzA4Q1x1MzA4Qlx1MzA4OFx1MzA0Nlx1MzA2Qlx1MzA1OVx1MzA4QjwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM2ZTU1NDQ7XCI+XG4gICAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgICAgc2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHNcbiAgICAgICAgICAgICAgICAgICAgICAgID8gbWF4VHVybnMgPiAwXG4gICAgICAgICAgICAgICAgICAgICAgICAgID8gYE9OXHVGRjFBXHU0RUQ2XHUzMDZFXHU0RUJBXHUzMDZFXHU5MDMyXHU4ODRDXHUzMDZCXHU1NDA4XHUzMDhGXHUzMDVCXHUzMDY2XHUzMDAxXHU4MUVBXHU1MjA2XHUzMDZFXHU3NTZBXHUzMDZCXHU2NzAwXHU1OTI3ICR7bWF4VHVybnN9IFx1NTZERVx1NTIwNlx1MzA3RVx1MzA2N1x1OTAyM1x1N0Q5QVx1MzA2N1x1MzBDMFx1MzBBNFx1MzBCOVx1MzA5Mlx1NjMyRlx1MzA4Q1x1MzA3RVx1MzA1OVx1MzAwMmBcbiAgICAgICAgICAgICAgICAgICAgICAgICAgOiAnT05cdUZGMUFcdTMwN0VcdTMwNjBcdThBQjBcdTMwODJcdTYzMkZcdTMwNjNcdTMwNjZcdTMwNDRcdTMwNkFcdTMwNDRcdTMwNUZcdTMwODFcdTMwMDFcdTkwMUFcdTVFMzhcdTMwNjlcdTMwNEFcdTMwOEExXHU1NkRFXHUzMDRCXHUzMDg5XHUzMEI5XHUzMEJGXHUzMEZDXHUzMEM4XHUzMDU3XHUzMDdFXHUzMDU5XHUzMDAyJ1xuICAgICAgICAgICAgICAgICAgICAgICAgOiAnT0ZGXHVGRjFBXHU5MDE0XHU0RTJEXHU1M0MyXHU1MkEwXHUzMDU3XHUzMDVGXHU0RUJBXHUzMDgyXHUzMDAxXHU5MDFBXHU1RTM4XHUzMDY5XHUzMDRBXHUzMDhBMVx1MzBCRlx1MzBGQ1x1MzBGMzFcdTU2REVcdTMwNUFcdTMwNjRcdTYzMkZcdTMwOEFcdTMwN0VcdTMwNTlcdTMwMDInXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJqb2luLXRvZ2dsZS1lcXVhbGl6ZVwiIGNsYXNzPVwiYnRuIHN3aXRjaC1idG4gJHtzZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscyA/ICdidG4tdGVhbCcgOiAnJ31cIj5cbiAgICAgICAgICAgICAgICAgICR7c2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHMgPyAnT05cdUZGMDhcdTU2REVcdTY1NzBcdTU0MDhcdTMwOEZcdTMwNUJcdUZGMDknIDogJ09GRlx1RkYwODFcdTU2REVcdTMwNUFcdTMwNjRcdUZGMDknfVxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICB0aGlzLmpvaW5Qb3NNb2RlICE9PSAnc3RhcnQnICYmIHNldHRpbmdzLmVxdWFsaXplSm9pblJvbGxzICYmIG1heFR1cm5zID4gMFxuICAgICAgICAgICAgICAgICAgPyAnPGRpdiBzdHlsZT1cIm1hcmdpbi10b3A6NnB4O2ZvbnQtc2l6ZToxMXB4O2ZvbnQtd2VpZ2h0OjcwMDtjb2xvcjojYjQ1MzA5O1wiPlx1MjAzQlx1OTAxNFx1NEUyRFx1NEY0RFx1N0Y2RVx1MzA0Qlx1MzA4OVx1MzA2RVx1NTQwOFx1NkQ0MVx1MzA2OFx1NTZERVx1NjU3MFx1NTQwOFx1MzA4Rlx1MzA1Qlx1MzA5Mlx1NTQwQ1x1NjY0Mlx1MzA2Qk9OXHUzMDZCXHUzMDU5XHUzMDhCXHUzMDY4XHU2NzA5XHU1MjI5XHUzMDZCXHUzMDZBXHUzMDhBXHUzMDg0XHUzMDU5XHUzMDQ0XHUzMDVGXHUzMDgxXHUzMDAxXHU1RkM1XHU4OTgxXHUzMDZCXHU1RkRDXHUzMDU4XHUzMDY2T0ZGXHUzMDZCXHUzMDY3XHUzMDREXHUzMDdFXHUzMDU5XHUzMDAyPC9kaXY+J1xuICAgICAgICAgICAgICAgICAgOiAnJ1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLWpvaW4tY2FuY2VsXCIgY2xhc3M9XCJidG5cIj5cdTMwQURcdTMwRTNcdTMwRjNcdTMwQkJcdTMwRUI8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tam9pbi1jb25maXJtXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiAke3BsYXllcnMubGVuZ3RoID49IDEwMCA/ICdkaXNhYmxlZCcgOiAnJ30+XHUyNzk1IFx1MzA1M1x1MzA2RVx1OEEyRFx1NUI5QVx1MzA2N1x1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1MzA1OVx1MzA4Qlx1RkYwMTwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIGJpbmRNaWRHYW1lSm9pbk1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGRyYWZ0ID0gdGhpcy5qb2luRHJhZnQgfHwgY3JlYXRlUGxheWVyQ29uZmlnKHRoaXMuZW5naW5lLmdldFBsYXllcnMoKS5sZW5ndGgpO1xuICAgIHRoaXMuam9pbkRyYWZ0ID0gZHJhZnQ7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI21vZGFsLWJhY2tkcm9wJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmICgoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQpLmlkID09PSAnbW9kYWwtYmFja2Ryb3AnKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuY2xvc2VJbkdhbWVNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW1vZGFsLWNsb3NlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VJbkdhbWVNb2RhbCgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWpvaW4tY2FuY2VsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2xvc2VJbkdhbWVNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgbmFtZUlucHV0ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNqb2luLW5hbWUtaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgICBuYW1lSW5wdXQ/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgZHJhZnQubmFtZSA9IG5hbWVJbnB1dC52YWx1ZTtcbiAgICAgIGNvbnN0IGVtcHR5ID0gIWRyYWZ0Lm5hbWUudHJpbSgpO1xuICAgICAgbmFtZUlucHV0LmNsYXNzTGlzdC50b2dnbGUoJ2ludmFsaWQnLCBlbXB0eSk7XG4gICAgICB0aGlzLmpvaW5Gb3JtRXJyb3IgPSBlbXB0eSA/ICdcdTUzQzJcdTUyQTBcdTgwMDVcdTMwNkVcdTU0MERcdTUyNERcdTMwOTJcdTUxNjVcdTUyOUJcdTMwNTdcdTMwNjZcdTMwNEZcdTMwNjBcdTMwNTVcdTMwNDRcdTMwMDInIDogJyc7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2pvaW4tY29sb3ItYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGNvbnN0IGlkeCA9IFRPS0VOX0NPTE9SUy5pbmRleE9mKGRyYWZ0LmNvbG9yKTtcbiAgICAgIGRyYWZ0LmNvbG9yID0gVE9LRU5fQ09MT1JTWyhpZHggKyAxKSAlIFRPS0VOX0NPTE9SUy5sZW5ndGhdO1xuICAgICAgdGhpcy5yZW5kZXJQbGF5aW5nKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2pvaW4taWNvbi1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgY29uc3QgaWR4ID0gUFJFU0VUX0FWQVRBUlMuZmluZEluZGV4KChhKSA9PiBhLmlkID09PSBkcmFmdC5hdmF0YXJQcmVzZXQpO1xuICAgICAgZHJhZnQuYXZhdGFyUHJlc2V0ID0gUFJFU0VUX0FWQVRBUlNbKGlkeCArIDEpICUgUFJFU0VUX0FWQVRBUlMubGVuZ3RoXS5pZDtcbiAgICAgIGRyYWZ0LmF2YXRhckRhdGFVcmwgPSBudWxsO1xuICAgICAgdGhpcy5yZW5kZXJQbGF5aW5nKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaWxlSW5wdXQgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2pvaW4tZmlsZS1pbnB1dCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsO1xuICAgIGZpbGVJbnB1dD8uYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgYXN5bmMgKCkgPT4ge1xuICAgICAgY29uc3QgZmlsZSA9IGZpbGVJbnB1dC5maWxlcz8uWzBdO1xuICAgICAgaWYgKCFmaWxlKSByZXR1cm47XG4gICAgICBjb25zdCBkYXRhVXJsID0gYXdhaXQgdGhpcy5yZXNpemVVcGxvYWRlZEF2YXRhcihmaWxlKTtcbiAgICAgIGlmIChkYXRhVXJsKSB7XG4gICAgICAgIGRyYWZ0LmF2YXRhckRhdGFVcmwgPSBkYXRhVXJsO1xuICAgICAgICB0aGlzLnJlbmRlclBsYXlpbmcoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjam9pbi1jbGVhci1pbWcnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgZHJhZnQuYXZhdGFyRGF0YVVybCA9IG51bGw7XG4gICAgICB0aGlzLnJlbmRlclBsYXlpbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsKCcuam9pbi1wb3MtY2hvaWNlJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuam9pblBvc01vZGUgPSAoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0Lm1vZGUgYXMgTWlkR2FtZUpvaW5Qb3NpdGlvbk1vZGU7XG4gICAgICAgIHRoaXMucmVuZGVyUGxheWluZygpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2pvaW4tdG9nZ2xlLWVxdWFsaXplJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMuZW5naW5lLmdldFNldHRpbmdzKCkuZXF1YWxpemVKb2luUm9sbHM7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRFcXVhbGl6ZUpvaW5Sb2xscyghY3VyKTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWpvaW4tY29uZmlybScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghZHJhZnQubmFtZS50cmltKCkpIHtcbiAgICAgICAgdGhpcy5qb2luRm9ybUVycm9yID0gJ1x1NTNDMlx1NTJBMFx1ODAwNVx1MzA2RVx1NTQwRFx1NTI0RFx1MzA5Mlx1NTE2NVx1NTI5Qlx1MzA1N1x1MzA2Nlx1MzA0Rlx1MzA2MFx1MzA1NVx1MzA0NFx1MzAwMic7XG4gICAgICAgIHRoaXMucmVuZGVyUGxheWluZygpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBhdWRpby5wbGF5KCdnb29kJyk7XG4gICAgICBjb25zdCBhZGRlZCA9IHRoaXMuZW5naW5lLmFkZE1pZEdhbWVQbGF5ZXIoeyAuLi5kcmFmdCB9LCB0aGlzLmpvaW5Qb3NNb2RlKTtcbiAgICAgIGlmIChhZGRlZCkge1xuICAgICAgICB0aGlzLmpvaW5EcmFmdCA9IG51bGw7XG4gICAgICAgIHRoaXMuam9pbkZvcm1FcnJvciA9ICcnO1xuICAgICAgICB0aGlzLmNsb3NlSW5HYW1lTW9kYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5HYW1lU2V0dGluZ3NNb2RhbEh0bWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBzZXR0aW5ncyA9IHRoaXMuZW5naW5lLmdldFNldHRpbmdzKCk7XG4gICAgY29uc3QgcGxheWVycyA9IHRoaXMuZW5naW5lLmdldFBsYXllcnMoKTtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWJhY2tkcm9wXCIgaWQ9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtc2hlbGxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlx1MjY5OVx1RkUwRiBcdTMwQjJcdTMwRkNcdTMwRTBcdTUxODVcdThBMkRcdTVCOUE8L2gzPlxuICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1tb2RhbC1jbG9zZVwiIGNsYXNzPVwiYnRuIGJ0bi1zbVwiPlx1MjcxNSBcdTk1ODlcdTMwNThcdTMwOEI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYm9keVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNlY3Rpb24tY2FyZFwiPlxuICAgICAgICAgICAgICA8aDM+XHU5MDMyXHU4ODRDXHU0RTJEXHUzMEIyXHUzMEZDXHUzMEUwXHUzMDZFXHUzMEVCXHUzMEZDXHUzMEVCXHU4QTJEXHU1QjlBPC9oMz5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRvZ2dsZS1yb3dcIj5cbiAgICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZpZWxkLWxhYmVsXCI+XHVEODNDXHVERkIyIFx1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1NjY0Mlx1MzA2RVx1MzBDMFx1MzBBNFx1MzBCOVx1NTZERVx1NjU3MFx1NTQwOFx1MzA4Rlx1MzA1QjwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM2ZTU1NDQ7XCI+XG4gICAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgICAgc2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHNcbiAgICAgICAgICAgICAgICAgICAgICAgID8gJ09OXHVGRjFBXHU5MDE0XHU0RTJEXHU1M0MyXHU1MkEwXHUzMDU3XHUzMDVGXHU0RUJBXHUzMDZGXHU0RUQ2XHUzMDZFXHU1M0MyXHU1MkEwXHU4MDA1XHUzMDY4XHU1NDBDXHUzMDU4XHU1NkRFXHU2NTcwXHUzMDdFXHUzMDY3XHU5MDIzXHU3RDlBXHUzMDY3XHU2MzJGXHUzMDhDXHUzMDdFXHUzMDU5XHUzMDAyJ1xuICAgICAgICAgICAgICAgICAgICAgICAgOiAnT0ZGXHVGRjFBXHU5MDE0XHU0RTJEXHU1M0MyXHU1MkEwXHUzMDU3XHUzMDVGXHU0RUJBXHUzMDgyXHU5MDFBXHU1RTM4XHUzMDY5XHUzMDRBXHUzMDhBMVx1MzBCRlx1MzBGQ1x1MzBGMzFcdTU2REVcdTMwNUFcdTMwNjRcdTYzMkZcdTMwOEFcdTMwN0VcdTMwNTlcdTMwMDInXG4gICAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxidXR0b24gaWQ9XCJpbmdhbWUtdG9nZ2xlLWVxdWFsaXplXCIgY2xhc3M9XCJidG4gc3dpdGNoLWJ0biAke3NldHRpbmdzLmVxdWFsaXplSm9pblJvbGxzID8gJ2J0bi10ZWFsJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICAgJHtzZXR0aW5ncy5lcXVhbGl6ZUpvaW5Sb2xscyA/ICdPTlx1RkYwOFx1NTZERVx1NjU3MFx1NTQwOFx1MzA4Rlx1MzA1Qlx1RkYwOScgOiAnT0ZGXHVGRjA4MVx1NTZERVx1MzA1QVx1MzA2NFx1RkYwOSd9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidG9nZ2xlLXJvd1wiIHN0eWxlPVwiYm9yZGVyLXRvcDoxcHggZGFzaGVkICNlNmQxYjE7cGFkZGluZy10b3A6MTBweDtcIj5cbiAgICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZpZWxkLWxhYmVsXCI+XHVEODNDXHVERkFGIFx1MzBENFx1MzBDM1x1MzBCRlx1MzBFQVx1MzBCNFx1MzBGQ1x1MzBFQlx1OEEyRFx1NUI5QTwvZGl2PlxuICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4O2NvbG9yOiM2ZTU1NDQ7XCI+XG4gICAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgICAgc2V0dGluZ3MuZXhhY3RHb2FsXG4gICAgICAgICAgICAgICAgICAgICAgICA/ICdPTlx1RkYxQVx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA2Qlx1MzBENFx1MzBDM1x1MzBCRlx1MzBFQVx1NkI2Mlx1MzA3RVx1MzA4OVx1MzA2QVx1MzA0NFx1MzA2OFx1NEY1OVx1MzA2M1x1MzA1Rlx1NjU3MFx1MzA2MFx1MzA1MVx1NjIzQlx1MzA4QVx1MzA3RVx1MzA1OVx1MzAwMidcbiAgICAgICAgICAgICAgICAgICAgICAgIDogJ09GRlx1RkYxQVx1MzBCNFx1MzBGQ1x1MzBFQlx1NEVFNVx1NEUwQVx1MzA2RVx1NzZFRVx1MzA0Q1x1NTFGQVx1MzA4Q1x1MzA3MFx1MzA1RFx1MzA2RVx1MzA3RVx1MzA3RVx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA2Qlx1MzA2QVx1MzA4QVx1MzA3RVx1MzA1OVx1MzAwMidcbiAgICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImluZ2FtZS10b2dnbGUtZXhhY3RcIiBjbGFzcz1cImJ0biBzd2l0Y2gtYnRuICR7c2V0dGluZ3MuZXhhY3RHb2FsID8gJ2J0bi10ZWFsJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgICAgJHtzZXR0aW5ncy5leGFjdEdvYWwgPyAnT05cdUZGMDhcdTMwRDRcdTMwQzNcdTMwQkZcdTMwRUFcdUZGMDknIDogJ09GRlx1RkYwOFx1OTAxQVx1NUUzOFx1RkYwOSd9XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzZWN0aW9uLWNhcmRcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206MDtcIj5cbiAgICAgICAgICAgICAgPGgzPlx1OTAxNFx1NEUyRFx1NTNDMlx1NTJBMFx1MzBGQlx1MzBCMlx1MzBGQ1x1MzBFMFx1N0JBMVx1NzQwNjwvaDM+XG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTJweDtjb2xvcjojNmU1NTQ0O21hcmdpbi1ib3R0b206MTBweDtcIj5cbiAgICAgICAgICAgICAgICBcdTczRkVcdTU3MjggJHtwbGF5ZXJzLmxlbmd0aH1cdTRFQkEgLyAke3NldHRpbmdzLnRpbGVDb3VudH1cdTMwREVcdTMwQjkgXHUzMEZCIFx1MzBCRlx1MzBGQ1x1MzBGMyAke3RoaXMuZW5naW5lLmdldFR1cm5Db3VudCgpfVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJvdy13cmFwXCI+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zZXR0aW5ncy1vcGVuLWpvaW5cIiBjbGFzcz1cImJ0biBidG4tdGVhbFwiICR7cGxheWVycy5sZW5ndGggPj0gMTAwID8gJ2Rpc2FibGVkJyA6ICcnfT5cdTI3OTUgXHU5MDE0XHU0RTJEXHU1M0MyXHU1MkEwXHVGRjA4XHUzMEQ3XHUzMEVDXHUzMEE0XHUzMEU0XHUzMEZDXHU4RkZEXHU1MkEwXHVGRjA5PC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zZXR0aW5ncy1mdWxsLXNldHVwXCIgY2xhc3M9XCJidG4gYnRuLWdvbGRcIj5cdUQ4M0RcdUREMjcgXHU4QTczXHU3RDMwXHU4QTJEXHU1QjlBXHUzMDc4XHVGRjA4XHU2NzAwXHU1MjFEXHUzMDRCXHUzMDg5XHUzMDg0XHUzMDhBXHU3NkY0XHUzMDU5XHVGRjA5PC9idXR0b24+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zZXR0aW5ncy10aXRsZVwiIGNsYXNzPVwiYnRuXCI+XHVEODNDXHVERkUwIFx1MzBCRlx1MzBBNFx1MzBDOFx1MzBFQlx1MzA3OFx1NjIzQlx1MzA4QjwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIj5cbiAgICAgICAgICAgIDxidXR0b24gaWQ9XCJidG4tc2V0dGluZ3MtcmVzdW1lXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5cdUQ4M0NcdURGQjIgXHUzMEIyXHUzMEZDXHUzMEUwXHUzMDZCXHU2MjNCXHUzMDhCPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEluR2FtZVNldHRpbmdzTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNtb2RhbC1iYWNrZHJvcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5pZCA9PT0gJ21vZGFsLWJhY2tkcm9wJykge1xuICAgICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLmNsb3NlSW5HYW1lTW9kYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1tb2RhbC1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlSW5HYW1lTW9kYWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zZXR0aW5ncy1yZXN1bWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jbG9zZUluR2FtZU1vZGFsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNpbmdhbWUtdG9nZ2xlLWVxdWFsaXplJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMuZW5naW5lLmdldFNldHRpbmdzKCkuZXF1YWxpemVKb2luUm9sbHM7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRFcXVhbGl6ZUpvaW5Sb2xscyghY3VyKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2luZ2FtZS10b2dnbGUtZXhhY3QnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgY29uc3QgY3VyID0gdGhpcy5lbmdpbmUuZ2V0U2V0dGluZ3MoKS5leGFjdEdvYWw7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRFeGFjdEdvYWwoIWN1cik7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2V0dGluZ3Mtb3Blbi1qb2luJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub3BlbkluR2FtZU1vZGFsKCdqb2luJyk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2V0dGluZ3MtZnVsbC1zZXR1cCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmluR2FtZU1vZGFsID0gbnVsbDtcbiAgICAgIHRoaXMuZW5naW5lLnJlc3VtZSgpO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0U2NyZWVuKCdzZXR1cCcpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXNldHRpbmdzLXRpdGxlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuaW5HYW1lTW9kYWwgPSBudWxsO1xuICAgICAgdGhpcy5lbmdpbmUucmVzdW1lKCk7XG4gICAgICB0aGlzLmVuZ2luZS5zZXRTY3JlZW4oJ3RpdGxlJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHBsYXllcnMgPSBbLi4udGhpcy5lbmdpbmUuZ2V0UGxheWVycygpXS5zb3J0KChhLCBiKSA9PiB7XG4gICAgICBpZiAoYS5maW5pc2hlZCAmJiBiLmZpbmlzaGVkKSByZXR1cm4gKGEucmFuayB8fCA5OTkpIC0gKGIucmFuayB8fCA5OTkpO1xuICAgICAgaWYgKGEuZmluaXNoZWQpIHJldHVybiAtMTtcbiAgICAgIGlmIChiLmZpbmlzaGVkKSByZXR1cm4gMTtcbiAgICAgIGlmIChiLnBvaW50cyAhPT0gYS5wb2ludHMpIHJldHVybiBiLnBvaW50cyAtIGEucG9pbnRzO1xuICAgICAgcmV0dXJuIGIucG9zaXRpb24gLSBhLnBvc2l0aW9uO1xuICAgIH0pO1xuXG4gICAgY29uc3QgdG9wMyA9IHBsYXllcnMuc2xpY2UoMCwgMyk7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdHMtc2hlbGxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJlc3VsdHMtaGVhZFwiPlxuICAgICAgICAgIDxoMj5cdUQ4M0NcdURGQzYgXHU2NzAwXHU3RDQyXHU3RDUwXHU2NzlDXHU3NjdBXHU4ODY4XHVGRjAxPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwb2RpdW0tcm93XCI+XG4gICAgICAgICAgJHt0b3AzXG4gICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAocCwgaSkgPT4gYDxkaXYgY2xhc3M9XCJwb2RpdW0tY2FyZCAke2kgPT09IDAgPyAncmFuay0xJyA6ICcnfVwiPlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MjBweDtmb250LXdlaWdodDo4MDA7bWFyZ2luLWJvdHRvbTo2cHg7XCI+XG4gICAgICAgICAgICAgICAgICAke2kgPT09IDAgPyAnXHVEODNFXHVERDQ3IDFcdTRGNEQnIDogaSA9PT0gMSA/ICdcdUQ4M0VcdURENDggMlx1NEY0RCcgOiAnXHVEODNFXHVERDQ5IDNcdTRGNEQnfVxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7anVzdGlmeS1jb250ZW50OmNlbnRlcjttYXJnaW4tYm90dG9tOjZweDtcIj5cbiAgICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJBdmF0YXJIdG1sKHAsIDUyKX1cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC13ZWlnaHQ6ODAwO2ZvbnQtc2l6ZToxNXB4O1wiPiR7dGhpcy5lc2NhcGVIdG1sKHAubmFtZSl9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNnB4O2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjojYzQ0MTJmO21hcmdpbi10b3A6NHB4O1wiPiR7cC5wb2ludHN9IHB0PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2NvbG9yOiM2ZTU1NDQ7XCI+XHUzMEI0XHUzMEZDXHUzMEVCXHU5ODA2XHU0RjREOiAke3AucmFuayA/IGAke3AucmFua31cdTRGNERgIDogJ1x1NjcyQVx1NTIzMFx1OTA1NCd9PC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgIClcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHRzLXRhYmxlLXdyYXBcIj5cbiAgICAgICAgICA8dGFibGUgY2xhc3M9XCJyZXN1bHRzLXRhYmxlXCI+XG4gICAgICAgICAgICA8dGhlYWQ+XG4gICAgICAgICAgICAgIDx0cj5cbiAgICAgICAgICAgICAgICA8dGg+XHU5ODA2XHU0RjREPC90aD5cbiAgICAgICAgICAgICAgICA8dGg+XHU1M0MyXHU1MkEwXHU4MDA1PC90aD5cbiAgICAgICAgICAgICAgICA8dGg+XHUzMEI0XHUzMEZDXHUzMEVCXHU5ODA2PC90aD5cbiAgICAgICAgICAgICAgICA8dGg+XHU5ODA2XHU0RjREcHQ8L3RoPlxuICAgICAgICAgICAgICAgIDx0aD5cdTMwREVcdTMwQjlwdDwvdGg+XG4gICAgICAgICAgICAgICAgPHRoPlx1NTQwOFx1OEEwOHB0PC90aD5cbiAgICAgICAgICAgICAgPC90cj5cbiAgICAgICAgICAgIDwvdGhlYWQ+XG4gICAgICAgICAgICA8dGJvZHk+XG4gICAgICAgICAgICAgICR7cGxheWVyc1xuICAgICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgICAocCwgaSkgPT4gYDx0cj5cbiAgICAgICAgICAgICAgICAgICAgPHRkPjxzdHJvbmc+JHtpICsgMX1cdTRGNEQ8L3N0cm9uZz48L3RkPlxuICAgICAgICAgICAgICAgICAgICA8dGQ+XG4gICAgICAgICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweDtcIj5cbiAgICAgICAgICAgICAgICAgICAgICAgICR7dGhpcy5yZW5kZXJBdmF0YXJIdG1sKHAsIDI4KX1cbiAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKHAubmFtZSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8L3RkPlxuICAgICAgICAgICAgICAgICAgICA8dGQ+JHtwLnJhbmsgPyBgJHtwLnJhbmt9XHU0RjREYCA6IGBcdTY3MkFcdTMwQjRcdTMwRkNcdTMwRUIgKCR7cC5wb3NpdGlvbn1cdTMwREVcdTMwQjkpYH08L3RkPlxuICAgICAgICAgICAgICAgICAgICA8dGQ+JHtwLnJhbmtQb2ludHN9IHB0PC90ZD5cbiAgICAgICAgICAgICAgICAgICAgPHRkPiR7cC50aWxlQm9udXNQb2ludHMgPj0gMCA/IGArJHtwLnRpbGVCb251c1BvaW50c31gIDogcC50aWxlQm9udXNQb2ludHN9IHB0PC90ZD5cbiAgICAgICAgICAgICAgICAgICAgPHRkPjxzdHJvbmc+JHtwLnBvaW50c30gcHQ8L3N0cm9uZz48L3RkPlxuICAgICAgICAgICAgICAgICAgPC90cj5gXG4gICAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICAgIDwvdGJvZHk+XG4gICAgICAgICAgPC90YWJsZT5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyZXN1bHRzLWZvb3RcIj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwiYnRuLXJlcGxheS1zYW1lXCIgY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIj5cdUQ4M0NcdURGQjIgXHU1NDBDXHUzMDU4XHU4QTJEXHU1QjlBXHUzMDY3XHUzMDgyXHUzMDQ2XHU0RTAwXHU1RUE2PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1yZXN1bHRzLXNldHVwXCIgY2xhc3M9XCJidG4gYnRuLWdvbGRcIj5cdTI2OTlcdUZFMEYgXHU4QTJEXHU1QjlBXHUzMDkyXHU1OTA5XHU2NkY0XHUzMDU5XHUzMDhCPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1yZXN1bHRzLXRpdGxlXCIgY2xhc3M9XCJidG5cIj5cdTMwQkZcdTMwQTRcdTMwQzhcdTMwRUJcdTMwNzg8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVwbGF5LXNhbWUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmdpbmUuc3RhcnRNYXRjaCgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3VsdHMtc2V0dXAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0U2NyZWVuKCdzZXR1cCcpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3VsdHMtdGl0bGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmdpbmUuc2V0U2NyZWVuKCd0aXRsZScpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRJbnZhbGlkUGxheWVySW5kaWNlcyhzZXR0aW5nczogR2FtZVNldHRpbmdzKTogbnVtYmVyW10ge1xuICAgIGNvbnN0IHJlczogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNldHRpbmdzLnBsYXllckNvdW50OyBpKyspIHtcbiAgICAgIGlmICghc2V0dGluZ3MucGxheWVyc1tpXT8ubmFtZT8udHJpbSgpKSB7XG4gICAgICAgIHJlcy5wdXNoKGkpO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gcmVzO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoU2V0dXBWYWxpZGF0aW9uRm9vdGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHNldHRpbmdzID0gdGhpcy5lbmdpbmUuZ2V0U2V0dGluZ3MoKTtcbiAgICBjb25zdCBpbnZhbGlkSW5kaWNlcyA9IHRoaXMuZ2V0SW52YWxpZFBsYXllckluZGljZXMoc2V0dGluZ3MpO1xuICAgIGNvbnN0IG1zZ0VsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNzZXR1cC12YWxpZGF0aW9uJyk7XG4gICAgY29uc3QgbGF1bmNoQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc2V0dXAtbGF1bmNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIGlmIChtc2dFbCkge1xuICAgICAgaWYgKGludmFsaWRJbmRpY2VzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgbXNnRWwuY2xhc3NOYW1lID0gJ3ZhbGlkYXRpb24tbXNnJztcbiAgICAgICAgbXNnRWwudGV4dENvbnRlbnQgPSBgXHUyNkEwIFx1NjcyQVx1NTE2NVx1NTI5Qlx1MzA2RVx1NTNDMlx1NTJBMFx1ODAwNVx1NTQwRFx1MzA0Q1x1MzA0Mlx1MzA4QVx1MzA3RVx1MzA1OVx1RkYwOFx1NTQwRFx1NTI0RFx1MzA2Rlx1NUZDNVx1OTgwOFx1MzA2N1x1MzA1OVx1RkYxQSR7aW52YWxpZEluZGljZXMuc2xpY2UoMCwgNSkubWFwKChpKSA9PiBgIyR7aSArIDF9YCkuam9pbignLCAnKX0ke2ludmFsaWRJbmRpY2VzLmxlbmd0aCA+IDUgPyAnXHUyMDI2JyA6ICcnfVx1RkYwOWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtc2dFbC5jbGFzc05hbWUgPSAnJztcbiAgICAgICAgbXNnRWwuc2V0QXR0cmlidXRlKCdzdHlsZScsICdmb250LXNpemU6MTNweDtmb250LXdlaWdodDo3MDA7Y29sb3I6IzE5N2M2OTsnKTtcbiAgICAgICAgbXNnRWwudGV4dENvbnRlbnQgPSBgXHUyNzEzIFx1NkU5Nlx1NTA5OU9LXHVGRjAxXHVGRjA4JHtzZXR0aW5ncy5wbGF5ZXJDb3VudH1cdTRFQkEgLyAke3NldHRpbmdzLnRpbGVDb3VudH1cdTMwREVcdTMwQjkgLyBcdTMwRDRcdTMwQzNcdTMwQkZcdTMwRUE6JHtzZXR0aW5ncy5leGFjdEdvYWwgPyAnT04nIDogJ09GRid9IC8gXHU1NkRFXHU2NTcwXHU1NDA4XHUzMDhGXHUzMDVCOiR7c2V0dGluZ3MuZXF1YWxpemVKb2luUm9sbHMgPyAnT04nIDogJ09GRid9XHVGRjA5YDtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGxhdW5jaEJ0bikge1xuICAgICAgbGF1bmNoQnRuLmRpc2FibGVkID0gaW52YWxpZEluZGljZXMubGVuZ3RoID4gMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckF2YXRhckh0bWwocDogUGxheWVyQ29uZmlnIHwgUGxheWVyUnVudGltZSwgc2l6ZVB4OiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGNvbnN0IHByZXNldCA9IFBSRVNFVF9BVkFUQVJTLmZpbmQoKGEpID0+IGEuaWQgPT09IHAuYXZhdGFyUHJlc2V0KSB8fCBQUkVTRVRfQVZBVEFSU1swXTtcbiAgICBpZiAocC5hdmF0YXJEYXRhVXJsKSB7XG4gICAgICByZXR1cm4gYDxkaXYgY2xhc3M9XCJhdmF0YXItY2lyY2xlXCIgc3R5bGU9XCJ3aWR0aDoke3NpemVQeH1weDtoZWlnaHQ6JHtzaXplUHh9cHg7Ym9yZGVyLWNvbG9yOiR7cC5jb2xvcn07XCI+XG4gICAgICAgIDxpbWcgc3JjPVwiJHt0aGlzLmVzY2FwZUF0dHIocC5hdmF0YXJEYXRhVXJsKX1cIiBhbHQ9XCJcIj5cbiAgICAgIDwvZGl2PmA7XG4gICAgfVxuICAgIGNvbnN0IGZvbnRTaXplID0gTWF0aC5yb3VuZChzaXplUHggKiAwLjUpO1xuICAgIHJldHVybiBgPGRpdiBjbGFzcz1cImF2YXRhci1jaXJjbGVcIiBzdHlsZT1cIndpZHRoOiR7c2l6ZVB4fXB4O2hlaWdodDoke3NpemVQeH1weDtiYWNrZ3JvdW5kOiR7cC5jb2xvcn07Y29sb3I6I2ZmZjtmb250LXNpemU6JHtmb250U2l6ZX1weDtcIj5cbiAgICAgICR7cHJlc2V0LnN5bWJvbH1cbiAgICA8L2Rpdj5gO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyByZXNpemVVcGxvYWRlZEF2YXRhcihmaWxlOiBGaWxlKTogUHJvbWlzZTxzdHJpbmcgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHVybCA9IFVSTC5jcmVhdGVPYmplY3RVUkwoZmlsZSk7XG4gICAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICAgIGF3YWl0IG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICAgICAgaW1nLm9ubG9hZCA9ICgpID0+IHJlc29sdmUoKTtcbiAgICAgICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZWplY3QobmV3IEVycm9yKCdsb2FkIGZhaWxlZCcpKTtcbiAgICAgICAgaW1nLnNyYyA9IHVybDtcbiAgICAgIH0pO1xuICAgICAgVVJMLnJldm9rZU9iamVjdFVSTCh1cmwpO1xuXG4gICAgICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICAgIGNhbnZhcy53aWR0aCA9IDk2O1xuICAgICAgY2FudmFzLmhlaWdodCA9IDk2O1xuICAgICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgICAgY29uc3QgbWluU2lkZSA9IE1hdGgubWluKGltZy53aWR0aCwgaW1nLmhlaWdodCk7XG4gICAgICBjb25zdCBzeCA9IChpbWcud2lkdGggLSBtaW5TaWRlKSAqIDAuNTtcbiAgICAgIGNvbnN0IHN5ID0gKGltZy5oZWlnaHQgLSBtaW5TaWRlKSAqIDAuNTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBzeCwgc3ksIG1pblNpZGUsIG1pblNpZGUsIDAsIDAsIDk2LCA5Nik7XG4gICAgICByZXR1cm4gY2FudmFzLnRvRGF0YVVSTCgnaW1hZ2UvanBlZycsIDAuOCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIHJldHVybiBzdHJcbiAgICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpXG4gICAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVBdHRyKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gdGhpcy5lc2NhcGVIdG1sKHN0cikucmVwbGFjZSgvJy9nLCAnJiMzOTsnKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFVQSxLQUFDLFdBQVc7QUFFVjtBQVNBLFVBQUlBLGdCQUFlLFdBQVc7QUFDNUIsYUFBSyxLQUFLO0FBQUEsTUFDWjtBQUNBLE1BQUFBLGNBQWEsWUFBWTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFLdkIsTUFBTSxXQUFXO0FBQ2YsY0FBSSxPQUFPLFFBQVFDO0FBR25CLGVBQUssV0FBVztBQUdoQixlQUFLLGtCQUFrQixDQUFDO0FBQ3hCLGVBQUssZ0JBQWdCO0FBR3JCLGVBQUssVUFBVSxDQUFDO0FBQ2hCLGVBQUssU0FBUyxDQUFDO0FBQ2YsZUFBSyxTQUFTO0FBQ2QsZUFBSyxVQUFVO0FBQ2YsZUFBSyxnQkFBZ0I7QUFDckIsZUFBSyxhQUFjLE9BQU8sV0FBVyxlQUFlLE9BQU8sWUFBYSxPQUFPLFlBQVk7QUFHM0YsZUFBSyxhQUFhO0FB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QUEsVUFDaEcsV0FBVyxLQUFLLElBQUksSUFBSSxLQUFLLElBQUksS0FBSyxPQUFPLE1BQU0sU0FBUyxLQUFLLGdCQUFnQixTQUFTLENBQUM7QUFBQSxVQUMzRixXQUFXLE9BQU8sTUFBTSxjQUFjLFlBQVksTUFBTSxZQUFZLGdCQUFnQjtBQUFBLFVBQ3BGLG1CQUNFLE9BQU8sTUFBTSxzQkFBc0IsWUFDL0IsTUFBTSxvQkFDTixnQkFBZ0I7QUFBQSxVQUN0QixTQUFTLE1BQU0sUUFBUSxNQUFNLE9BQU8sS0FBSyxNQUFNLFFBQVEsVUFBVSxJQUM3RCxNQUFNLFVBQ04sZ0JBQWdCO0FBQUEsUUFDdEI7QUFDQSxlQUFPLE9BQU8sUUFBUSxTQUFTLE9BQU8sYUFBYTtBQUNqRCxpQkFBTyxRQUFRLEtBQUssbUJBQW1CLE9BQU8sUUFBUSxNQUFNLENBQUM7QUFBQSxRQUMvRDtBQUNBLGVBQU8sZUFBZSxNQUFNO0FBQUEsTUFDOUI7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBRUEsT0FBRyxPQUFPO0FBQUEsRUFDWixHQUFHO0FBRUgsUUFBTSxRQUFRLElBQVUsYUFBTTtBQUM5QixRQUFNLFVBQVUsQ0FBQyxTQUFpQjtBQUNoQywwQkFBc0IsT0FBTztBQUM3QixVQUFNLE9BQU8sSUFBSTtBQUNqQixVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDMUMsV0FBTyxLQUFLLElBQUksS0FBSztBQUNyQixtQkFBZTtBQUNmLFlBQVEsT0FBTztBQUFBLEVBQ2pCO0FBQ0Esd0JBQXNCLE9BQU87QUFDL0I7QUFFQSxLQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkhvd2xlckdsb2JhbCIsICJIb3dsZXIiLCAiZSIsICJpIiwgImF1ZGlvIiwgIkhvd2wiLCAiU291bmQiLCAiVEhSRUUiLCAiVEhSRUUiXQp9Cg==
