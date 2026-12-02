/* CHIMERA and Tonejs/Midi browser distribution. See chimera-midi-LICENSE.txt. */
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

// tooldeps/node_modules/midi-file/lib/midi-parser.js
var require_midi_parser = __commonJS({
  "tooldeps/node_modules/midi-file/lib/midi-parser.js"(exports, module) {
    function parseMidi2(data) {
      var p = new Parser(data);
      var headerChunk = p.readChunk();
      if (headerChunk.id != "MThd")
        throw "Bad MIDI file.  Expected 'MHdr', got: '" + headerChunk.id + "'";
      var header = parseHeader(headerChunk.data);
      var tracks = [];
      for (var i = 0; !p.eof() && i < header.numTracks; i++) {
        var trackChunk = p.readChunk();
        if (trackChunk.id != "MTrk")
          throw "Bad MIDI file.  Expected 'MTrk', got: '" + trackChunk.id + "'";
        var track = parseTrack(trackChunk.data);
        tracks.push(track);
      }
      return {
        header,
        tracks
      };
    }
    function parseHeader(data) {
      var p = new Parser(data);
      var format = p.readUInt16();
      var numTracks = p.readUInt16();
      var result = {
        format,
        numTracks
      };
      var timeDivision = p.readUInt16();
      if (timeDivision & 32768) {
        result.framesPerSecond = 256 - (timeDivision >> 8);
        result.ticksPerFrame = timeDivision & 255;
      } else {
        result.ticksPerBeat = timeDivision;
      }
      return result;
    }
    function parseTrack(data) {
      var p = new Parser(data);
      var events = [];
      while (!p.eof()) {
        var event = readEvent();
        events.push(event);
      }
      return events;
      var lastEventTypeByte = null;
      function readEvent() {
        var event2 = {};
        event2.deltaTime = p.readVarInt();
        var eventTypeByte = p.readUInt8();
        if ((eventTypeByte & 240) === 240) {
          if (eventTypeByte === 255) {
            event2.meta = true;
            var metatypeByte = p.readUInt8();
            var length = p.readVarInt();
            switch (metatypeByte) {
              case 0:
                event2.type = "sequenceNumber";
                if (length !== 2) throw "Expected length for sequenceNumber event is 2, got " + length;
                event2.number = p.readUInt16();
                return event2;
              case 1:
                event2.type = "text";
                event2.text = p.readString(length);
                return event2;
              case 2:
                event2.type = "copyrightNotice";
                event2.text = p.readString(length);
                return event2;
              case 3:
                event2.type = "trackName";
                event2.text = p.readString(length);
                return event2;
              case 4:
                event2.type = "instrumentName";
                event2.text = p.readString(length);
                return event2;
              case 5:
                event2.type = "lyrics";
                event2.text = p.readString(length);
                return event2;
              case 6:
                event2.type = "marker";
                event2.text = p.readString(length);
                return event2;
              case 7:
                event2.type = "cuePoint";
                event2.text = p.readString(length);
                return event2;
              case 32:
                event2.type = "channelPrefix";
                if (length != 1) throw "Expected length for channelPrefix event is 1, got " + length;
                event2.channel = p.readUInt8();
                return event2;
              case 33:
                event2.type = "portPrefix";
                if (length != 1) throw "Expected length for portPrefix event is 1, got " + length;
                event2.port = p.readUInt8();
                return event2;
              case 47:
                event2.type = "endOfTrack";
                if (length != 0) throw "Expected length for endOfTrack event is 0, got " + length;
                return event2;
              case 81:
                event2.type = "setTempo";
                if (length != 3) throw "Expected length for setTempo event is 3, got " + length;
                event2.microsecondsPerBeat = p.readUInt24();
                return event2;
              case 84:
                event2.type = "smpteOffset";
                if (length != 5) throw "Expected length for smpteOffset event is 5, got " + length;
                var hourByte = p.readUInt8();
                var FRAME_RATES = { 0: 24, 32: 25, 64: 29, 96: 30 };
                event2.frameRate = FRAME_RATES[hourByte & 96];
                event2.hour = hourByte & 31;
                event2.min = p.readUInt8();
                event2.sec = p.readUInt8();
                event2.frame = p.readUInt8();
                event2.subFrame = p.readUInt8();
                return event2;
              case 88:
                event2.type = "timeSignature";
                if (length != 2 && length != 4) throw "Expected length for timeSignature event is 4 or 2, got " + length;
                event2.numerator = p.readUInt8();
                event2.denominator = 1 << p.readUInt8();
                if (length === 4) {
                  event2.metronome = p.readUInt8();
                  event2.thirtyseconds = p.readUInt8();
                } else {
                  event2.metronome = 36;
                  event2.thirtyseconds = 8;
                }
                return event2;
              case 89:
                event2.type = "keySignature";
                if (length != 2) throw "Expected length for keySignature event is 2, got " + length;
                event2.key = p.readInt8();
                event2.scale = p.readUInt8();
                return event2;
              case 127:
                event2.type = "sequencerSpecific";
                event2.data = p.readBytes(length);
                return event2;
              default:
                event2.type = "unknownMeta";
                event2.data = p.readBytes(length);
                event2.metatypeByte = metatypeByte;
                return event2;
            }
          } else if (eventTypeByte == 240) {
            event2.type = "sysEx";
            var length = p.readVarInt();
            event2.data = p.readBytes(length);
            return event2;
          } else if (eventTypeByte == 247) {
            event2.type = "endSysEx";
            var length = p.readVarInt();
            event2.data = p.readBytes(length);
            return event2;
          } else {
            throw "Unrecognised MIDI event type byte: " + eventTypeByte;
          }
        } else {
          var param1;
          if ((eventTypeByte & 128) === 0) {
            if (lastEventTypeByte === null)
              throw "Running status byte encountered before status byte";
            param1 = eventTypeByte;
            eventTypeByte = lastEventTypeByte;
            event2.running = true;
          } else {
            param1 = p.readUInt8();
            lastEventTypeByte = eventTypeByte;
          }
          var eventType = eventTypeByte >> 4;
          event2.channel = eventTypeByte & 15;
          switch (eventType) {
            case 8:
              event2.type = "noteOff";
              event2.noteNumber = param1;
              event2.velocity = p.readUInt8();
              return event2;
            case 9:
              var velocity = p.readUInt8();
              event2.type = velocity === 0 ? "noteOff" : "noteOn";
              event2.noteNumber = param1;
              event2.velocity = velocity;
              if (velocity === 0) event2.byte9 = true;
              return event2;
            case 10:
              event2.type = "noteAftertouch";
              event2.noteNumber = param1;
              event2.amount = p.readUInt8();
              return event2;
            case 11:
              event2.type = "controller";
              event2.controllerType = param1;
              event2.value = p.readUInt8();
              return event2;
            case 12:
              event2.type = "programChange";
              event2.programNumber = param1;
              return event2;
            case 13:
              event2.type = "channelAftertouch";
              event2.amount = param1;
              return event2;
            case 14:
              event2.type = "pitchBend";
              event2.value = param1 + (p.readUInt8() << 7) - 8192;
              return event2;
            default:
              throw "Unrecognised MIDI event type: " + eventType;
          }
        }
      }
    }
    function Parser(data) {
      this.buffer = data;
      this.bufferLen = this.buffer.length;
      this.pos = 0;
    }
    Parser.prototype.eof = function() {
      return this.pos >= this.bufferLen;
    };
    Parser.prototype.readUInt8 = function() {
      var result = this.buffer[this.pos];
      this.pos += 1;
      return result;
    };
    Parser.prototype.readInt8 = function() {
      var u = this.readUInt8();
      if (u & 128)
        return u - 256;
      else
        return u;
    };
    Parser.prototype.readUInt16 = function() {
      var b0 = this.readUInt8(), b1 = this.readUInt8();
      return (b0 << 8) + b1;
    };
    Parser.prototype.readInt16 = function() {
      var u = this.readUInt16();
      if (u & 32768)
        return u - 65536;
      else
        return u;
    };
    Parser.prototype.readUInt24 = function() {
      var b0 = this.readUInt8(), b1 = this.readUInt8(), b2 = this.readUInt8();
      return (b0 << 16) + (b1 << 8) + b2;
    };
    Parser.prototype.readInt24 = function() {
      var u = this.readUInt24();
      if (u & 8388608)
        return u - 16777216;
      else
        return u;
    };
    Parser.prototype.readUInt32 = function() {
      var b0 = this.readUInt8(), b1 = this.readUInt8(), b2 = this.readUInt8(), b3 = this.readUInt8();
      return (b0 << 24) + (b1 << 16) + (b2 << 8) + b3;
    };
    Parser.prototype.readBytes = function(len) {
      var bytes = this.buffer.slice(this.pos, this.pos + len);
      this.pos += len;
      return bytes;
    };
    Parser.prototype.readString = function(len) {
      var bytes = this.readBytes(len);
      return String.fromCharCode.apply(null, bytes);
    };
    Parser.prototype.readVarInt = function() {
      var result = 0;
      while (!this.eof()) {
        var b = this.readUInt8();
        if (b & 128) {
          result += b & 127;
          result <<= 7;
        } else {
          return result + b;
        }
      }
      return result;
    };
    Parser.prototype.readChunk = function() {
      var id = this.readString(4);
      var length = this.readUInt32();
      var data = this.readBytes(length);
      return {
        id,
        length,
        data
      };
    };
    module.exports = parseMidi2;
  }
});

// tooldeps/node_modules/midi-file/lib/midi-writer.js
var require_midi_writer = __commonJS({
  "tooldeps/node_modules/midi-file/lib/midi-writer.js"(exports, module) {
    function writeMidi(data, opts) {
      if (typeof data !== "object")
        throw "Invalid MIDI data";
      opts = opts || {};
      var header = data.header || {};
      var tracks = data.tracks || [];
      var i, len = tracks.length;
      var w = new Writer();
      writeHeader(w, header, len);
      for (i = 0; i < len; i++) {
        writeTrack(w, tracks[i], opts);
      }
      return w.buffer;
    }
    function writeHeader(w, header, numTracks) {
      var format = header.format == null ? 1 : header.format;
      var timeDivision = 128;
      if (header.timeDivision) {
        timeDivision = header.timeDivision;
      } else if (header.ticksPerFrame && header.framesPerSecond) {
        timeDivision = -(header.framesPerSecond & 255) << 8 | header.ticksPerFrame & 255;
      } else if (header.ticksPerBeat) {
        timeDivision = header.ticksPerBeat & 32767;
      }
      var h = new Writer();
      h.writeUInt16(format);
      h.writeUInt16(numTracks);
      h.writeUInt16(timeDivision);
      w.writeChunk("MThd", h.buffer);
    }
    function writeTrack(w, track, opts) {
      var t = new Writer();
      var i, len = track.length;
      var eventTypeByte = null;
      for (i = 0; i < len; i++) {
        if (opts.running === false || !opts.running && !track[i].running) eventTypeByte = null;
        eventTypeByte = writeEvent(t, track[i], eventTypeByte, opts.useByte9ForNoteOff);
      }
      w.writeChunk("MTrk", t.buffer);
    }
    function writeEvent(w, event, lastEventTypeByte, useByte9ForNoteOff) {
      var type = event.type;
      var deltaTime = event.deltaTime;
      var text = event.text || "";
      var data = event.data || [];
      var eventTypeByte = null;
      w.writeVarInt(deltaTime);
      switch (type) {
        // meta events
        case "sequenceNumber":
          w.writeUInt8(255);
          w.writeUInt8(0);
          w.writeVarInt(2);
          w.writeUInt16(event.number);
          break;
        case "text":
          w.writeUInt8(255);
          w.writeUInt8(1);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "copyrightNotice":
          w.writeUInt8(255);
          w.writeUInt8(2);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "trackName":
          w.writeUInt8(255);
          w.writeUInt8(3);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "instrumentName":
          w.writeUInt8(255);
          w.writeUInt8(4);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "lyrics":
          w.writeUInt8(255);
          w.writeUInt8(5);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "marker":
          w.writeUInt8(255);
          w.writeUInt8(6);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "cuePoint":
          w.writeUInt8(255);
          w.writeUInt8(7);
          w.writeVarInt(text.length);
          w.writeString(text);
          break;
        case "channelPrefix":
          w.writeUInt8(255);
          w.writeUInt8(32);
          w.writeVarInt(1);
          w.writeUInt8(event.channel);
          break;
        case "portPrefix":
          w.writeUInt8(255);
          w.writeUInt8(33);
          w.writeVarInt(1);
          w.writeUInt8(event.port);
          break;
        case "endOfTrack":
          w.writeUInt8(255);
          w.writeUInt8(47);
          w.writeVarInt(0);
          break;
        case "setTempo":
          w.writeUInt8(255);
          w.writeUInt8(81);
          w.writeVarInt(3);
          w.writeUInt24(event.microsecondsPerBeat);
          break;
        case "smpteOffset":
          w.writeUInt8(255);
          w.writeUInt8(84);
          w.writeVarInt(5);
          var FRAME_RATES = { 24: 0, 25: 32, 29: 64, 30: 96 };
          var hourByte = event.hour & 31 | FRAME_RATES[event.frameRate];
          w.writeUInt8(hourByte);
          w.writeUInt8(event.min);
          w.writeUInt8(event.sec);
          w.writeUInt8(event.frame);
          w.writeUInt8(event.subFrame);
          break;
        case "timeSignature":
          w.writeUInt8(255);
          w.writeUInt8(88);
          w.writeVarInt(4);
          w.writeUInt8(event.numerator);
          var denominator = Math.floor(Math.log(event.denominator) / Math.LN2) & 255;
          w.writeUInt8(denominator);
          w.writeUInt8(event.metronome);
          w.writeUInt8(event.thirtyseconds || 8);
          break;
        case "keySignature":
          w.writeUInt8(255);
          w.writeUInt8(89);
          w.writeVarInt(2);
          w.writeInt8(event.key);
          w.writeUInt8(event.scale);
          break;
        case "sequencerSpecific":
          w.writeUInt8(255);
          w.writeUInt8(127);
          w.writeVarInt(data.length);
          w.writeBytes(data);
          break;
        case "unknownMeta":
          if (event.metatypeByte != null) {
            w.writeUInt8(255);
            w.writeUInt8(event.metatypeByte);
            w.writeVarInt(data.length);
            w.writeBytes(data);
          }
          break;
        // system-exclusive
        case "sysEx":
          w.writeUInt8(240);
          w.writeVarInt(data.length);
          w.writeBytes(data);
          break;
        case "endSysEx":
          w.writeUInt8(247);
          w.writeVarInt(data.length);
          w.writeBytes(data);
          break;
        // channel events
        case "noteOff":
          var noteByte = useByte9ForNoteOff !== false && event.byte9 || useByte9ForNoteOff && event.velocity == 0 ? 144 : 128;
          eventTypeByte = noteByte | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.noteNumber);
          w.writeUInt8(event.velocity);
          break;
        case "noteOn":
          eventTypeByte = 144 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.noteNumber);
          w.writeUInt8(event.velocity);
          break;
        case "noteAftertouch":
          eventTypeByte = 160 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.noteNumber);
          w.writeUInt8(event.amount);
          break;
        case "controller":
          eventTypeByte = 176 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.controllerType);
          w.writeUInt8(event.value);
          break;
        case "programChange":
          eventTypeByte = 192 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.programNumber);
          break;
        case "channelAftertouch":
          eventTypeByte = 208 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          w.writeUInt8(event.amount);
          break;
        case "pitchBend":
          eventTypeByte = 224 | event.channel;
          if (eventTypeByte !== lastEventTypeByte) w.writeUInt8(eventTypeByte);
          var value14 = 8192 + event.value;
          var lsb14 = value14 & 127;
          var msb14 = value14 >> 7 & 127;
          w.writeUInt8(lsb14);
          w.writeUInt8(msb14);
          break;
        default:
          throw "Unrecognized event type: " + type;
      }
      return eventTypeByte;
    }
    function Writer() {
      this.buffer = [];
    }
    Writer.prototype.writeUInt8 = function(v2) {
      this.buffer.push(v2 & 255);
    };
    Writer.prototype.writeInt8 = Writer.prototype.writeUInt8;
    Writer.prototype.writeUInt16 = function(v2) {
      var b0 = v2 >> 8 & 255, b1 = v2 & 255;
      this.writeUInt8(b0);
      this.writeUInt8(b1);
    };
    Writer.prototype.writeInt16 = Writer.prototype.writeUInt16;
    Writer.prototype.writeUInt24 = function(v2) {
      var b0 = v2 >> 16 & 255, b1 = v2 >> 8 & 255, b2 = v2 & 255;
      this.writeUInt8(b0);
      this.writeUInt8(b1);
      this.writeUInt8(b2);
    };
    Writer.prototype.writeInt24 = Writer.prototype.writeUInt24;
    Writer.prototype.writeUInt32 = function(v2) {
      var b0 = v2 >> 24 & 255, b1 = v2 >> 16 & 255, b2 = v2 >> 8 & 255, b3 = v2 & 255;
      this.writeUInt8(b0);
      this.writeUInt8(b1);
      this.writeUInt8(b2);
      this.writeUInt8(b3);
    };
    Writer.prototype.writeInt32 = Writer.prototype.writeUInt32;
    Writer.prototype.writeBytes = function(arr) {
      this.buffer = this.buffer.concat(Array.prototype.slice.call(arr, 0));
    };
    Writer.prototype.writeString = function(str) {
      var i, len = str.length, arr = [];
      for (i = 0; i < len; i++) {
        arr.push(str.codePointAt(i));
      }
      this.writeBytes(arr);
    };
    Writer.prototype.writeVarInt = function(v2) {
      if (v2 < 0) throw "Cannot write negative variable-length integer";
      if (v2 <= 127) {
        this.writeUInt8(v2);
      } else {
        var i = v2;
        var bytes = [];
        bytes.push(i & 127);
        i >>= 7;
        while (i) {
          var b = i & 127 | 128;
          bytes.push(b);
          i >>= 7;
        }
        this.writeBytes(bytes.reverse());
      }
    };
    Writer.prototype.writeChunk = function(id, data) {
      this.writeString(id);
      this.writeUInt32(data.length);
      this.writeBytes(data);
    };
    module.exports = writeMidi;
  }
});

// tooldeps/node_modules/midi-file/index.js
var require_midi_file = __commonJS({
  "tooldeps/node_modules/midi-file/index.js"(exports) {
    exports.parseMidi = require_midi_parser();
    exports.writeMidi = require_midi_writer();
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/BinarySearch.js
var require_BinarySearch = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/BinarySearch.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.insert = exports.search = void 0;
    function search(array, value, prop) {
      if (prop === void 0) {
        prop = "ticks";
      }
      var beginning = 0;
      var len = array.length;
      var end = len;
      if (len > 0 && array[len - 1][prop] <= value) {
        return len - 1;
      }
      while (beginning < end) {
        var midPoint = Math.floor(beginning + (end - beginning) / 2);
        var event_1 = array[midPoint];
        var nextEvent = array[midPoint + 1];
        if (event_1[prop] === value) {
          for (var i = midPoint; i < array.length; i++) {
            var testEvent = array[i];
            if (testEvent[prop] === value) {
              midPoint = i;
            }
          }
          return midPoint;
        } else if (event_1[prop] < value && nextEvent[prop] > value) {
          return midPoint;
        } else if (event_1[prop] > value) {
          end = midPoint;
        } else if (event_1[prop] < value) {
          beginning = midPoint + 1;
        }
      }
      return -1;
    }
    exports.search = search;
    function insert(array, event, prop) {
      if (prop === void 0) {
        prop = "ticks";
      }
      if (array.length) {
        var index = search(array, event[prop], prop);
        array.splice(index + 1, 0, event);
      } else {
        array.push(event);
      }
    }
    exports.insert = insert;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Header.js
var require_Header = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Header.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Header = exports.keySignatureKeys = void 0;
    var BinarySearch_1 = require_BinarySearch();
    var privatePPQMap = /* @__PURE__ */ new WeakMap();
    exports.keySignatureKeys = [
      "Cb",
      "Gb",
      "Db",
      "Ab",
      "Eb",
      "Bb",
      "F",
      "C",
      "G",
      "D",
      "A",
      "E",
      "B",
      "F#",
      "C#"
    ];
    var Header = (
      /** @class */
      (function() {
        function Header2(midiData) {
          var _this = this;
          this.tempos = [];
          this.timeSignatures = [];
          this.keySignatures = [];
          this.meta = [];
          this.name = "";
          privatePPQMap.set(this, 480);
          if (midiData) {
            privatePPQMap.set(this, midiData.header.ticksPerBeat);
            midiData.tracks.forEach(function(track) {
              track.forEach(function(event) {
                if (event.meta) {
                  if (event.type === "timeSignature") {
                    _this.timeSignatures.push({
                      ticks: event.absoluteTime,
                      timeSignature: [
                        event.numerator,
                        event.denominator
                      ]
                    });
                  } else if (event.type === "setTempo") {
                    _this.tempos.push({
                      bpm: 6e7 / event.microsecondsPerBeat,
                      ticks: event.absoluteTime
                    });
                  } else if (event.type === "keySignature") {
                    _this.keySignatures.push({
                      key: exports.keySignatureKeys[event.key + 7],
                      scale: event.scale === 0 ? "major" : "minor",
                      ticks: event.absoluteTime
                    });
                  }
                }
              });
            });
            var firstTrackCurrentTicks_1 = 0;
            midiData.tracks[0].forEach(function(event) {
              firstTrackCurrentTicks_1 += event.deltaTime;
              if (event.meta) {
                if (event.type === "trackName") {
                  _this.name = event.text;
                } else if (event.type === "text" || event.type === "cuePoint" || event.type === "marker" || event.type === "lyrics") {
                  _this.meta.push({
                    text: event.text,
                    ticks: firstTrackCurrentTicks_1,
                    type: event.type
                  });
                }
              }
            });
            this.update();
          }
        }
        Header2.prototype.update = function() {
          var _this = this;
          var currentTime = 0;
          var lastEventBeats = 0;
          this.tempos.sort(function(a, b) {
            return a.ticks - b.ticks;
          });
          this.tempos.forEach(function(event, index) {
            var lastBPM = index > 0 ? _this.tempos[index - 1].bpm : _this.tempos[0].bpm;
            var beats = event.ticks / _this.ppq - lastEventBeats;
            var elapsedSeconds = 60 / lastBPM * beats;
            event.time = elapsedSeconds + currentTime;
            currentTime = event.time;
            lastEventBeats += beats;
          });
          this.timeSignatures.sort(function(a, b) {
            return a.ticks - b.ticks;
          });
          this.timeSignatures.forEach(function(event, index) {
            var lastEvent = index > 0 ? _this.timeSignatures[index - 1] : _this.timeSignatures[0];
            var elapsedBeats = (event.ticks - lastEvent.ticks) / _this.ppq;
            var elapsedMeasures = elapsedBeats / lastEvent.timeSignature[0] / (lastEvent.timeSignature[1] / 4);
            lastEvent.measures = lastEvent.measures || 0;
            event.measures = elapsedMeasures + lastEvent.measures;
          });
        };
        Header2.prototype.ticksToSeconds = function(ticks) {
          var index = (0, BinarySearch_1.search)(this.tempos, ticks);
          if (index !== -1) {
            var tempo = this.tempos[index];
            var tempoTime = tempo.time;
            var elapsedBeats = (ticks - tempo.ticks) / this.ppq;
            return tempoTime + 60 / tempo.bpm * elapsedBeats;
          } else {
            var beats = ticks / this.ppq;
            return 60 / 120 * beats;
          }
        };
        Header2.prototype.ticksToMeasures = function(ticks) {
          var index = (0, BinarySearch_1.search)(this.timeSignatures, ticks);
          if (index !== -1) {
            var timeSigEvent = this.timeSignatures[index];
            var elapsedBeats = (ticks - timeSigEvent.ticks) / this.ppq;
            return timeSigEvent.measures + elapsedBeats / (timeSigEvent.timeSignature[0] / timeSigEvent.timeSignature[1]) / 4;
          } else {
            return ticks / this.ppq / 4;
          }
        };
        Object.defineProperty(Header2.prototype, "ppq", {
          /**
           * The number of ticks per quarter note.
           */
          get: function() {
            return privatePPQMap.get(this);
          },
          enumerable: false,
          configurable: true
        });
        Header2.prototype.secondsToTicks = function(seconds) {
          var index = (0, BinarySearch_1.search)(this.tempos, seconds, "time");
          if (index !== -1) {
            var tempo = this.tempos[index];
            var tempoTime = tempo.time;
            var elapsedTime = seconds - tempoTime;
            var elapsedBeats = elapsedTime / (60 / tempo.bpm);
            return Math.round(tempo.ticks + elapsedBeats * this.ppq);
          } else {
            var beats = seconds / (60 / 120);
            return Math.round(beats * this.ppq);
          }
        };
        Header2.prototype.toJSON = function() {
          return {
            keySignatures: this.keySignatures,
            meta: this.meta,
            name: this.name,
            ppq: this.ppq,
            tempos: this.tempos.map(function(t) {
              return {
                bpm: t.bpm,
                ticks: t.ticks
              };
            }),
            timeSignatures: this.timeSignatures
          };
        };
        Header2.prototype.fromJSON = function(json) {
          this.name = json.name;
          this.tempos = json.tempos.map(function(t) {
            return Object.assign({}, t);
          });
          this.timeSignatures = json.timeSignatures.map(function(t) {
            return Object.assign({}, t);
          });
          this.keySignatures = json.keySignatures.map(function(t) {
            return Object.assign({}, t);
          });
          this.meta = json.meta.map(function(t) {
            return Object.assign({}, t);
          });
          privatePPQMap.set(this, json.ppq);
          this.update();
        };
        Header2.prototype.setTempo = function(bpm) {
          this.tempos = [
            {
              bpm,
              ticks: 0
            }
          ];
          this.update();
        };
        return Header2;
      })()
    );
    exports.Header = Header;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/ControlChange.js
var require_ControlChange = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/ControlChange.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ControlChange = exports.controlChangeIds = exports.controlChangeNames = void 0;
    exports.controlChangeNames = {
      1: "modulationWheel",
      2: "breath",
      4: "footController",
      5: "portamentoTime",
      7: "volume",
      8: "balance",
      10: "pan",
      64: "sustain",
      65: "portamentoTime",
      66: "sostenuto",
      67: "softPedal",
      68: "legatoFootswitch",
      84: "portamentoControl"
    };
    exports.controlChangeIds = Object.keys(exports.controlChangeNames).reduce(function(obj, key) {
      obj[exports.controlChangeNames[key]] = key;
      return obj;
    }, {});
    var privateHeaderMap = /* @__PURE__ */ new WeakMap();
    var privateCCNumberMap = /* @__PURE__ */ new WeakMap();
    var ControlChange = (
      /** @class */
      (function() {
        function ControlChange2(event, header) {
          privateHeaderMap.set(this, header);
          privateCCNumberMap.set(this, event.controllerType);
          this.ticks = event.absoluteTime;
          this.value = event.value;
        }
        Object.defineProperty(ControlChange2.prototype, "number", {
          /**
           * The controller number
           */
          get: function() {
            return privateCCNumberMap.get(this);
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(ControlChange2.prototype, "name", {
          /**
           * return the common name of the control number if it exists
           */
          get: function() {
            if (exports.controlChangeNames[this.number]) {
              return exports.controlChangeNames[this.number];
            } else {
              return null;
            }
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(ControlChange2.prototype, "time", {
          /**
           * The time of the event in seconds
           */
          get: function() {
            var header = privateHeaderMap.get(this);
            return header.ticksToSeconds(this.ticks);
          },
          set: function(t) {
            var header = privateHeaderMap.get(this);
            this.ticks = header.secondsToTicks(t);
          },
          enumerable: false,
          configurable: true
        });
        ControlChange2.prototype.toJSON = function() {
          return {
            number: this.number,
            ticks: this.ticks,
            time: this.time,
            value: this.value
          };
        };
        return ControlChange2;
      })()
    );
    exports.ControlChange = ControlChange;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/ControlChanges.js
var require_ControlChanges = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/ControlChanges.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createControlChanges = void 0;
    var ControlChange_1 = require_ControlChange();
    function createControlChanges() {
      return new Proxy({}, {
        // tslint:disable-next-line: typedef
        get: function(target, handler) {
          if (target[handler]) {
            return target[handler];
          } else if (ControlChange_1.controlChangeIds.hasOwnProperty(handler)) {
            return target[ControlChange_1.controlChangeIds[handler]];
          }
        },
        // tslint:disable-next-line: typedef
        set: function(target, handler, value) {
          if (ControlChange_1.controlChangeIds.hasOwnProperty(handler)) {
            target[ControlChange_1.controlChangeIds[handler]] = value;
          } else {
            target[handler] = value;
          }
          return true;
        }
      });
    }
    exports.createControlChanges = createControlChanges;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/PitchBend.js
var require_PitchBend = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/PitchBend.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.PitchBend = void 0;
    var privateHeaderMap = /* @__PURE__ */ new WeakMap();
    var PitchBend = (
      /** @class */
      (function() {
        function PitchBend2(event, header) {
          privateHeaderMap.set(this, header);
          this.ticks = event.absoluteTime;
          this.value = event.value;
        }
        Object.defineProperty(PitchBend2.prototype, "time", {
          /**
           * The time of the event in seconds
           */
          get: function() {
            var header = privateHeaderMap.get(this);
            return header.ticksToSeconds(this.ticks);
          },
          set: function(t) {
            var header = privateHeaderMap.get(this);
            this.ticks = header.secondsToTicks(t);
          },
          enumerable: false,
          configurable: true
        });
        PitchBend2.prototype.toJSON = function() {
          return {
            ticks: this.ticks,
            time: this.time,
            value: this.value
          };
        };
        return PitchBend2;
      })()
    );
    exports.PitchBend = PitchBend;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/InstrumentMaps.js
var require_InstrumentMaps = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/InstrumentMaps.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DrumKitByPatchID = exports.InstrumentFamilyByID = exports.instrumentByPatchID = void 0;
    exports.instrumentByPatchID = [
      "acoustic grand piano",
      "bright acoustic piano",
      "electric grand piano",
      "honky-tonk piano",
      "electric piano 1",
      "electric piano 2",
      "harpsichord",
      "clavi",
      "celesta",
      "glockenspiel",
      "music box",
      "vibraphone",
      "marimba",
      "xylophone",
      "tubular bells",
      "dulcimer",
      "drawbar organ",
      "percussive organ",
      "rock organ",
      "church organ",
      "reed organ",
      "accordion",
      "harmonica",
      "tango accordion",
      "acoustic guitar (nylon)",
      "acoustic guitar (steel)",
      "electric guitar (jazz)",
      "electric guitar (clean)",
      "electric guitar (muted)",
      "overdriven guitar",
      "distortion guitar",
      "guitar harmonics",
      "acoustic bass",
      "electric bass (finger)",
      "electric bass (pick)",
      "fretless bass",
      "slap bass 1",
      "slap bass 2",
      "synth bass 1",
      "synth bass 2",
      "violin",
      "viola",
      "cello",
      "contrabass",
      "tremolo strings",
      "pizzicato strings",
      "orchestral harp",
      "timpani",
      "string ensemble 1",
      "string ensemble 2",
      "synthstrings 1",
      "synthstrings 2",
      "choir aahs",
      "voice oohs",
      "synth voice",
      "orchestra hit",
      "trumpet",
      "trombone",
      "tuba",
      "muted trumpet",
      "french horn",
      "brass section",
      "synthbrass 1",
      "synthbrass 2",
      "soprano sax",
      "alto sax",
      "tenor sax",
      "baritone sax",
      "oboe",
      "english horn",
      "bassoon",
      "clarinet",
      "piccolo",
      "flute",
      "recorder",
      "pan flute",
      "blown bottle",
      "shakuhachi",
      "whistle",
      "ocarina",
      "lead 1 (square)",
      "lead 2 (sawtooth)",
      "lead 3 (calliope)",
      "lead 4 (chiff)",
      "lead 5 (charang)",
      "lead 6 (voice)",
      "lead 7 (fifths)",
      "lead 8 (bass + lead)",
      "pad 1 (new age)",
      "pad 2 (warm)",
      "pad 3 (polysynth)",
      "pad 4 (choir)",
      "pad 5 (bowed)",
      "pad 6 (metallic)",
      "pad 7 (halo)",
      "pad 8 (sweep)",
      "fx 1 (rain)",
      "fx 2 (soundtrack)",
      "fx 3 (crystal)",
      "fx 4 (atmosphere)",
      "fx 5 (brightness)",
      "fx 6 (goblins)",
      "fx 7 (echoes)",
      "fx 8 (sci-fi)",
      "sitar",
      "banjo",
      "shamisen",
      "koto",
      "kalimba",
      "bag pipe",
      "fiddle",
      "shanai",
      "tinkle bell",
      "agogo",
      "steel drums",
      "woodblock",
      "taiko drum",
      "melodic tom",
      "synth drum",
      "reverse cymbal",
      "guitar fret noise",
      "breath noise",
      "seashore",
      "bird tweet",
      "telephone ring",
      "helicopter",
      "applause",
      "gunshot"
    ];
    exports.InstrumentFamilyByID = [
      "piano",
      "chromatic percussion",
      "organ",
      "guitar",
      "bass",
      "strings",
      "ensemble",
      "brass",
      "reed",
      "pipe",
      "synth lead",
      "synth pad",
      "synth effects",
      "world",
      "percussive",
      "sound effects"
    ];
    exports.DrumKitByPatchID = {
      0: "standard kit",
      8: "room kit",
      16: "power kit",
      24: "electronic kit",
      25: "tr-808 kit",
      32: "jazz kit",
      40: "brush kit",
      48: "orchestra kit",
      56: "sound fx kit"
    };
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Instrument.js
var require_Instrument = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Instrument.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Instrument = void 0;
    var InstrumentMaps_1 = require_InstrumentMaps();
    var privateTrackMap = /* @__PURE__ */ new WeakMap();
    var Instrument = (
      /** @class */
      (function() {
        function Instrument2(trackData, track) {
          this.number = 0;
          privateTrackMap.set(this, track);
          this.number = 0;
          if (trackData) {
            var programChange = trackData.find(function(e) {
              return e.type === "programChange";
            });
            if (programChange) {
              this.number = programChange.programNumber;
            }
          }
        }
        Object.defineProperty(Instrument2.prototype, "name", {
          /**
           * The common name of the instrument.
           */
          get: function() {
            if (this.percussion) {
              return InstrumentMaps_1.DrumKitByPatchID[this.number];
            } else {
              return InstrumentMaps_1.instrumentByPatchID[this.number];
            }
          },
          set: function(n) {
            var patchNumber = InstrumentMaps_1.instrumentByPatchID.indexOf(n);
            if (patchNumber !== -1) {
              this.number = patchNumber;
            }
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Instrument2.prototype, "family", {
          /**
           * The instrument family, e.g. "piano".
           */
          get: function() {
            if (this.percussion) {
              return "drums";
            } else {
              return InstrumentMaps_1.InstrumentFamilyByID[Math.floor(this.number / 8)];
            }
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Instrument2.prototype, "percussion", {
          /**
           * If the instrument is a percussion instrument.
           */
          get: function() {
            var track = privateTrackMap.get(this);
            return track.channel === 9;
          },
          enumerable: false,
          configurable: true
        });
        Instrument2.prototype.toJSON = function() {
          return {
            family: this.family,
            number: this.number,
            name: this.name
          };
        };
        Instrument2.prototype.fromJSON = function(json) {
          this.number = json.number;
        };
        return Instrument2;
      })()
    );
    exports.Instrument = Instrument;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Note.js
var require_Note = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Note.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Note = void 0;
    function midiToPitch(midi) {
      var octave = Math.floor(midi / 12) - 1;
      return midiToPitchClass(midi) + octave.toString();
    }
    function midiToPitchClass(midi) {
      var scaleIndexToNote = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      var note = midi % 12;
      return scaleIndexToNote[note];
    }
    function pitchClassToMidi(pitch) {
      var scaleIndexToNote = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      return scaleIndexToNote.indexOf(pitch);
    }
    var pitchToMidi = /* @__PURE__ */ (function() {
      var regexp = /^([a-g]{1}(?:b|#|x|bb)?)(-?[0-9]+)/i;
      var noteToScaleIndex = {
        // tslint:disable-next-line: object-literal-sort-keys
        cbb: -2,
        cb: -1,
        c: 0,
        "c#": 1,
        cx: 2,
        dbb: 0,
        db: 1,
        d: 2,
        "d#": 3,
        dx: 4,
        ebb: 2,
        eb: 3,
        e: 4,
        "e#": 5,
        ex: 6,
        fbb: 3,
        fb: 4,
        f: 5,
        "f#": 6,
        fx: 7,
        gbb: 5,
        gb: 6,
        g: 7,
        "g#": 8,
        gx: 9,
        abb: 7,
        ab: 8,
        a: 9,
        "a#": 10,
        ax: 11,
        bbb: 9,
        bb: 10,
        b: 11,
        "b#": 12,
        bx: 13
      };
      return function(note) {
        var split = regexp.exec(note);
        var pitch = split[1];
        var octave = split[2];
        var index = noteToScaleIndex[pitch.toLowerCase()];
        return index + (parseInt(octave, 10) + 1) * 12;
      };
    })();
    var privateHeaderMap = /* @__PURE__ */ new WeakMap();
    var Note = (
      /** @class */
      (function() {
        function Note2(noteOn, noteOff, header) {
          privateHeaderMap.set(this, header);
          this.midi = noteOn.midi;
          this.velocity = noteOn.velocity;
          this.noteOffVelocity = noteOff.velocity;
          this.ticks = noteOn.ticks;
          this.durationTicks = noteOff.ticks - noteOn.ticks;
        }
        Object.defineProperty(Note2.prototype, "name", {
          /**
           * The note name and octave in scientific pitch notation, e.g. "C4".
           */
          get: function() {
            return midiToPitch(this.midi);
          },
          set: function(n) {
            this.midi = pitchToMidi(n);
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Note2.prototype, "octave", {
          /**
           * The notes octave number.
           */
          get: function() {
            return Math.floor(this.midi / 12) - 1;
          },
          set: function(o) {
            var diff = o - this.octave;
            this.midi += diff * 12;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Note2.prototype, "pitch", {
          /**
           * The pitch class name. e.g. "A".
           */
          get: function() {
            return midiToPitchClass(this.midi);
          },
          set: function(p) {
            this.midi = 12 * (this.octave + 1) + pitchClassToMidi(p);
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Note2.prototype, "duration", {
          /**
           * The duration of the segment in seconds.
           */
          get: function() {
            var header = privateHeaderMap.get(this);
            return header.ticksToSeconds(this.ticks + this.durationTicks) - header.ticksToSeconds(this.ticks);
          },
          set: function(d) {
            var header = privateHeaderMap.get(this);
            var noteEndTicks = header.secondsToTicks(this.time + d);
            this.durationTicks = noteEndTicks - this.ticks;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Note2.prototype, "time", {
          /**
           * The time of the event in seconds.
           */
          get: function() {
            var header = privateHeaderMap.get(this);
            return header.ticksToSeconds(this.ticks);
          },
          set: function(t) {
            var header = privateHeaderMap.get(this);
            this.ticks = header.secondsToTicks(t);
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Note2.prototype, "bars", {
          /**
           * The number of measures (and partial measures) to this beat.
           * Takes into account time signature changes.
           * @readonly
           */
          get: function() {
            var header = privateHeaderMap.get(this);
            return header.ticksToMeasures(this.ticks);
          },
          enumerable: false,
          configurable: true
        });
        Note2.prototype.toJSON = function() {
          return {
            duration: this.duration,
            durationTicks: this.durationTicks,
            midi: this.midi,
            name: this.name,
            ticks: this.ticks,
            time: this.time,
            velocity: this.velocity
          };
        };
        return Note2;
      })()
    );
    exports.Note = Note;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Track.js
var require_Track = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Track.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Track = void 0;
    var BinarySearch_1 = require_BinarySearch();
    var ControlChange_1 = require_ControlChange();
    var ControlChanges_1 = require_ControlChanges();
    var PitchBend_1 = require_PitchBend();
    var Instrument_1 = require_Instrument();
    var Note_1 = require_Note();
    var privateHeaderMap = /* @__PURE__ */ new WeakMap();
    var Track = (
      /** @class */
      (function() {
        function Track2(trackData, header) {
          var _this = this;
          this.name = "";
          this.notes = [];
          this.controlChanges = (0, ControlChanges_1.createControlChanges)();
          this.pitchBends = [];
          privateHeaderMap.set(this, header);
          if (trackData) {
            var nameEvent = trackData.find(function(e) {
              return e.type === "trackName";
            });
            this.name = nameEvent ? nameEvent.text : "";
          }
          this.instrument = new Instrument_1.Instrument(trackData, this);
          this.channel = 0;
          if (trackData) {
            var noteOns = trackData.filter(function(event) {
              return event.type === "noteOn";
            });
            var noteOffs = trackData.filter(function(event) {
              return event.type === "noteOff";
            });
            var _loop_1 = function() {
              var currentNote = noteOns.shift();
              this_1.channel = currentNote.channel;
              var offIndex = noteOffs.findIndex(function(note) {
                return note.noteNumber === currentNote.noteNumber && note.absoluteTime >= currentNote.absoluteTime;
              });
              if (offIndex !== -1) {
                var noteOff = noteOffs.splice(offIndex, 1)[0];
                this_1.addNote({
                  durationTicks: noteOff.absoluteTime - currentNote.absoluteTime,
                  midi: currentNote.noteNumber,
                  noteOffVelocity: noteOff.velocity / 127,
                  ticks: currentNote.absoluteTime,
                  velocity: currentNote.velocity / 127
                });
              }
            };
            var this_1 = this;
            while (noteOns.length) {
              _loop_1();
            }
            var controlChanges = trackData.filter(function(event) {
              return event.type === "controller";
            });
            controlChanges.forEach(function(event) {
              _this.addCC({
                number: event.controllerType,
                ticks: event.absoluteTime,
                value: event.value / 127
              });
            });
            var pitchBends = trackData.filter(function(event) {
              return event.type === "pitchBend";
            });
            pitchBends.forEach(function(event) {
              _this.addPitchBend({
                ticks: event.absoluteTime,
                // Scale the value between -2^13 to 2^13 to -2 to 2.
                value: event.value / Math.pow(2, 13)
              });
            });
            var endOfTrackEvent = trackData.find(function(event) {
              return event.type === "endOfTrack";
            });
            this.endOfTrackTicks = endOfTrackEvent !== void 0 ? endOfTrackEvent.absoluteTime : void 0;
          }
        }
        Track2.prototype.addNote = function(props) {
          var header = privateHeaderMap.get(this);
          var note = new Note_1.Note({
            midi: 0,
            ticks: 0,
            velocity: 1
          }, {
            ticks: 0,
            velocity: 0
          }, header);
          Object.assign(note, props);
          (0, BinarySearch_1.insert)(this.notes, note, "ticks");
          return this;
        };
        Track2.prototype.addCC = function(props) {
          var header = privateHeaderMap.get(this);
          var cc = new ControlChange_1.ControlChange({
            controllerType: props.number
          }, header);
          delete props.number;
          Object.assign(cc, props);
          if (!Array.isArray(this.controlChanges[cc.number])) {
            this.controlChanges[cc.number] = [];
          }
          (0, BinarySearch_1.insert)(this.controlChanges[cc.number], cc, "ticks");
          return this;
        };
        Track2.prototype.addPitchBend = function(props) {
          var header = privateHeaderMap.get(this);
          var pb = new PitchBend_1.PitchBend({}, header);
          Object.assign(pb, props);
          (0, BinarySearch_1.insert)(this.pitchBends, pb, "ticks");
          return this;
        };
        Object.defineProperty(Track2.prototype, "duration", {
          /**
           * The end time of the last event in the track.
           */
          get: function() {
            if (!this.notes.length) {
              return 0;
            }
            var maxDuration = this.notes[this.notes.length - 1].time + this.notes[this.notes.length - 1].duration;
            for (var i = 0; i < this.notes.length - 1; i++) {
              var duration = this.notes[i].time + this.notes[i].duration;
              if (maxDuration < duration) {
                maxDuration = duration;
              }
            }
            return maxDuration;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Track2.prototype, "durationTicks", {
          /**
           * The end time of the last event in the track in ticks.
           */
          get: function() {
            if (!this.notes.length) {
              return 0;
            }
            var maxDuration = this.notes[this.notes.length - 1].ticks + this.notes[this.notes.length - 1].durationTicks;
            for (var i = 0; i < this.notes.length - 1; i++) {
              var duration = this.notes[i].ticks + this.notes[i].durationTicks;
              if (maxDuration < duration) {
                maxDuration = duration;
              }
            }
            return maxDuration;
          },
          enumerable: false,
          configurable: true
        });
        Track2.prototype.fromJSON = function(json) {
          var _this = this;
          this.name = json.name;
          this.channel = json.channel;
          this.instrument = new Instrument_1.Instrument(void 0, this);
          this.instrument.fromJSON(json.instrument);
          if (json.endOfTrackTicks !== void 0) {
            this.endOfTrackTicks = json.endOfTrackTicks;
          }
          for (var number in json.controlChanges) {
            if (json.controlChanges[number]) {
              json.controlChanges[number].forEach(function(cc) {
                _this.addCC({
                  number: cc.number,
                  ticks: cc.ticks,
                  value: cc.value
                });
              });
            }
          }
          json.notes.forEach(function(n) {
            _this.addNote({
              durationTicks: n.durationTicks,
              midi: n.midi,
              ticks: n.ticks,
              velocity: n.velocity
            });
          });
        };
        Track2.prototype.toJSON = function() {
          var controlChanges = {};
          for (var i = 0; i < 127; i++) {
            if (this.controlChanges.hasOwnProperty(i)) {
              controlChanges[i] = this.controlChanges[i].map(function(c2) {
                return c2.toJSON();
              });
            }
          }
          var json = {
            channel: this.channel,
            controlChanges,
            pitchBends: this.pitchBends.map(function(pb) {
              return pb.toJSON();
            }),
            instrument: this.instrument.toJSON(),
            name: this.name,
            notes: this.notes.map(function(n) {
              return n.toJSON();
            })
          };
          if (this.endOfTrackTicks !== void 0) {
            json.endOfTrackTicks = this.endOfTrackTicks;
          }
          return json;
        };
        return Track2;
      })()
    );
    exports.Track = Track;
  }
});

// tooldeps/node_modules/array-flatten/dist/index.js
var require_dist = __commonJS({
  "tooldeps/node_modules/array-flatten/dist/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function flatten(array) {
      var result = [];
      $flatten(array, result);
      return result;
    }
    exports.flatten = flatten;
    function $flatten(array, result) {
      for (var i = 0; i < array.length; i++) {
        var value = array[i];
        if (Array.isArray(value)) {
          $flatten(value, result);
        } else {
          result.push(value);
        }
      }
    }
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Encode.js
var require_Encode = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Encode.js"(exports) {
    "use strict";
    var __spreadArray = exports && exports.__spreadArray || function(to, from, pack) {
      if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
          if (!ar) ar = Array.prototype.slice.call(from, 0, i);
          ar[i] = from[i];
        }
      }
      return to.concat(ar || Array.prototype.slice.call(from));
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.encode = void 0;
    var midi_file_1 = require_midi_file();
    var Header_1 = require_Header();
    var array_flatten_1 = require_dist();
    function encodeNote(note, channel) {
      return [
        {
          absoluteTime: note.ticks,
          channel,
          deltaTime: 0,
          noteNumber: note.midi,
          type: "noteOn",
          velocity: Math.floor(note.velocity * 127)
        },
        {
          absoluteTime: note.ticks + note.durationTicks,
          channel,
          deltaTime: 0,
          noteNumber: note.midi,
          type: "noteOff",
          velocity: Math.floor(note.noteOffVelocity * 127)
        }
      ];
    }
    function encodeNotes(track) {
      return (0, array_flatten_1.flatten)(track.notes.map(function(note) {
        return encodeNote(note, track.channel);
      }));
    }
    function encodeControlChange(cc, channel) {
      return {
        absoluteTime: cc.ticks,
        channel,
        controllerType: cc.number,
        deltaTime: 0,
        type: "controller",
        value: Math.floor(cc.value * 127)
      };
    }
    function encodeControlChanges(track) {
      var controlChanges = [];
      for (var i = 0; i < 127; i++) {
        if (track.controlChanges.hasOwnProperty(i)) {
          track.controlChanges[i].forEach(function(cc) {
            controlChanges.push(encodeControlChange(cc, track.channel));
          });
        }
      }
      return controlChanges;
    }
    function encodePitchBend(pb, channel) {
      return {
        absoluteTime: pb.ticks,
        channel,
        deltaTime: 0,
        type: "pitchBend",
        value: pb.value
      };
    }
    function encodePitchBends(track) {
      var pitchBends = [];
      track.pitchBends.forEach(function(pb) {
        pitchBends.push(encodePitchBend(pb, track.channel));
      });
      return pitchBends;
    }
    function encodeInstrument(track) {
      return {
        absoluteTime: 0,
        channel: track.channel,
        deltaTime: 0,
        programNumber: track.instrument.number,
        type: "programChange"
      };
    }
    function encodeTrackName(name) {
      return {
        absoluteTime: 0,
        deltaTime: 0,
        meta: true,
        text: name,
        type: "trackName"
      };
    }
    function encodeTempo(tempo) {
      return {
        absoluteTime: tempo.ticks,
        deltaTime: 0,
        meta: true,
        microsecondsPerBeat: Math.floor(6e7 / tempo.bpm),
        type: "setTempo"
      };
    }
    function encodeTimeSignature(timeSig) {
      return {
        absoluteTime: timeSig.ticks,
        deltaTime: 0,
        denominator: timeSig.timeSignature[1],
        meta: true,
        metronome: 24,
        numerator: timeSig.timeSignature[0],
        thirtyseconds: 8,
        type: "timeSignature"
      };
    }
    function encodeKeySignature(keySig) {
      var keyIndex = Header_1.keySignatureKeys.indexOf(keySig.key);
      return {
        absoluteTime: keySig.ticks,
        deltaTime: 0,
        key: keyIndex + 7,
        meta: true,
        scale: keySig.scale === "major" ? 0 : 1,
        type: "keySignature"
      };
    }
    function encodeText(textEvent) {
      return {
        absoluteTime: textEvent.ticks,
        deltaTime: 0,
        meta: true,
        text: textEvent.text,
        type: textEvent.type
      };
    }
    function encode(midi) {
      var midiData = {
        header: {
          format: 1,
          numTracks: midi.tracks.length + 1,
          ticksPerBeat: midi.header.ppq
        },
        tracks: __spreadArray([
          __spreadArray(__spreadArray(__spreadArray(__spreadArray([
            // The name data.
            {
              absoluteTime: 0,
              deltaTime: 0,
              meta: true,
              text: midi.header.name,
              type: "trackName"
            }
          ], midi.header.keySignatures.map(function(keySig) {
            return encodeKeySignature(keySig);
          }), true), midi.header.meta.map(function(e) {
            return encodeText(e);
          }), true), midi.header.tempos.map(function(tempo) {
            return encodeTempo(tempo);
          }), true), midi.header.timeSignatures.map(function(timeSig) {
            return encodeTimeSignature(timeSig);
          }), true)
        ], midi.tracks.map(function(track) {
          return __spreadArray(__spreadArray(__spreadArray([
            // Add the name
            encodeTrackName(track.name),
            // the instrument
            encodeInstrument(track)
          ], encodeNotes(track), true), encodeControlChanges(track), true), encodePitchBends(track), true);
        }), true)
      };
      midiData.tracks = midiData.tracks.map(function(track) {
        track = track.sort(function(a, b) {
          return a.absoluteTime - b.absoluteTime;
        });
        var lastTime = 0;
        track.forEach(function(note) {
          note.deltaTime = note.absoluteTime - lastTime;
          lastTime = note.absoluteTime;
          delete note.absoluteTime;
        });
        track.push({
          deltaTime: 0,
          meta: true,
          type: "endOfTrack"
        });
        return track;
      });
      return new Uint8Array((0, midi_file_1.writeMidi)(midiData));
    }
    exports.encode = encode;
  }
});

// tooldeps/node_modules/@tonejs/midi/dist/Midi.js
var require_Midi = __commonJS({
  "tooldeps/node_modules/@tonejs/midi/dist/Midi.js"(exports) {
    "use strict";
    var __awaiter = exports && exports.__awaiter || function(thisArg, _arguments, P, generator) {
      function adopt(value) {
        return value instanceof P ? value : new P(function(resolve) {
          resolve(value);
        });
      }
      return new (P || (P = Promise))(function(resolve, reject) {
        function fulfilled(value) {
          try {
            step(generator.next(value));
          } catch (e) {
            reject(e);
          }
        }
        function rejected(value) {
          try {
            step(generator["throw"](value));
          } catch (e) {
            reject(e);
          }
        }
        function step(result) {
          result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
        }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
      });
    };
    var __generator = exports && exports.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v2) {
          return step([n, v2]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Header = exports.Track = exports.Midi = void 0;
    var midi_file_1 = require_midi_file();
    var Header_1 = require_Header();
    var Track_1 = require_Track();
    var Encode_1 = require_Encode();
    var Midi2 = (
      /** @class */
      (function() {
        function Midi3(midiArray) {
          var _this = this;
          var midiData = null;
          if (midiArray) {
            var midiArrayLike = midiArray instanceof ArrayBuffer ? new Uint8Array(midiArray) : midiArray;
            midiData = (0, midi_file_1.parseMidi)(midiArrayLike);
            midiData.tracks.forEach(function(track) {
              var currentTicks = 0;
              track.forEach(function(event) {
                currentTicks += event.deltaTime;
                event.absoluteTime = currentTicks;
              });
            });
            midiData.tracks = splitTracks(midiData.tracks);
          }
          this.header = new Header_1.Header(midiData);
          this.tracks = [];
          if (midiArray) {
            this.tracks = midiData.tracks.map(function(trackData) {
              return new Track_1.Track(trackData, _this.header);
            });
            if (midiData.header.format === 1 && this.tracks[0].duration === 0) {
              this.tracks.shift();
            }
          }
        }
        Midi3.fromUrl = function(url) {
          return __awaiter(this, void 0, void 0, function() {
            var response, arrayBuffer;
            return __generator(this, function(_a) {
              switch (_a.label) {
                case 0:
                  return [4, fetch(url)];
                case 1:
                  response = _a.sent();
                  if (!response.ok) return [3, 3];
                  return [4, response.arrayBuffer()];
                case 2:
                  arrayBuffer = _a.sent();
                  return [2, new Midi3(arrayBuffer)];
                case 3:
                  throw new Error("Could not load '".concat(url, "'"));
              }
            });
          });
        };
        Object.defineProperty(Midi3.prototype, "name", {
          /**
           * The name of the midi file, taken from the first track.
           */
          get: function() {
            return this.header.name;
          },
          set: function(n) {
            this.header.name = n;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Midi3.prototype, "duration", {
          /**
           * The total length of the file in seconds.
           */
          get: function() {
            var durations = this.tracks.map(function(t) {
              return t.duration;
            });
            return Math.max.apply(Math, durations);
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Midi3.prototype, "durationTicks", {
          /**
           * The total length of the file in ticks.
           */
          get: function() {
            var durationTicks = this.tracks.map(function(t) {
              return t.durationTicks;
            });
            return Math.max.apply(Math, durationTicks);
          },
          enumerable: false,
          configurable: true
        });
        Midi3.prototype.addTrack = function() {
          var track = new Track_1.Track(void 0, this.header);
          this.tracks.push(track);
          return track;
        };
        Midi3.prototype.toArray = function() {
          return (0, Encode_1.encode)(this);
        };
        Midi3.prototype.toJSON = function() {
          return {
            header: this.header.toJSON(),
            tracks: this.tracks.map(function(track) {
              return track.toJSON();
            })
          };
        };
        Midi3.prototype.fromJSON = function(json) {
          var _this = this;
          this.header = new Header_1.Header();
          this.header.fromJSON(json.header);
          this.tracks = json.tracks.map(function(trackJSON) {
            var track = new Track_1.Track(void 0, _this.header);
            track.fromJSON(trackJSON);
            return track;
          });
        };
        Midi3.prototype.clone = function() {
          var midi = new Midi3();
          midi.fromJSON(this.toJSON());
          return midi;
        };
        return Midi3;
      })()
    );
    exports.Midi = Midi2;
    var Track_2 = require_Track();
    Object.defineProperty(exports, "Track", { enumerable: true, get: function() {
      return Track_2.Track;
    } });
    var Header_2 = require_Header();
    Object.defineProperty(exports, "Header", { enumerable: true, get: function() {
      return Header_2.Header;
    } });
    function splitTracks(tracks) {
      var newTracks = [];
      for (var i = 0; i < tracks.length; i++) {
        var defaultTrack = newTracks.length;
        var trackMap = /* @__PURE__ */ new Map();
        var currentProgram = Array(16).fill(0);
        for (var _i = 0, _a = tracks[i]; _i < _a.length; _i++) {
          var event_1 = _a[_i];
          var targetTrack = defaultTrack;
          var channel = event_1.channel;
          if (channel !== void 0) {
            if (event_1.type === "programChange") {
              currentProgram[channel] = event_1.programNumber;
            }
            var program = currentProgram[channel];
            var trackKey = "".concat(program, " ").concat(channel);
            if (trackMap.has(trackKey)) {
              targetTrack = trackMap.get(trackKey);
            } else {
              targetTrack = defaultTrack + trackMap.size;
              trackMap.set(trackKey, targetTrack);
            }
          }
          if (!newTracks[targetTrack]) {
            newTracks.push([]);
          }
          newTracks[targetTrack].push(event_1);
        }
      }
      return newTracks;
    }
  }
});

// chimera-source/src/engine/physics.ts
var RHO = 114e-5;
var C_SOUND = 35e3;
var MU = 186e-6;
var NU = MU / RHO;
var RHO_C2 = RHO * C_SOUND * C_SOUND;
var CM_H2O = 980.665;
var WALL_SOFT = { mass: 1.5, resistance: 1600, stiffness: 3e5 };
var WALL_TRACHEA = { mass: 0.6, resistance: 1e3, stiffness: 1e6 };
var WALL_NASAL = { mass: 1, resistance: 3e3, stiffness: 1e6 };
var RE_CRIT = 1800;

// chimera-source/src/engine/util/math.ts
var TAU = Math.PI * 2;
var clamp = (x, lo, hi) => x < lo ? lo : x > hi ? hi : x;
var lerp = (a, b, t) => a + (b - a) * t;
var smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
var Rng = class {
  s;
  constructor(seed = 2654435769) {
    this.s = seed >>> 0 || 1;
  }
  next() {
    let t = this.s = this.s + 1831565813 | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  /** Uniform in [-1, 1). */
  bipolar() {
    return this.next() * 2 - 1;
  }
  /** Approximately standard normal (sum of 4 uniforms, scaled). Cheap and bounded. */
  gauss() {
    return (this.next() + this.next() + this.next() + this.next() - 2) * 1.7320508;
  }
};
var Drift = class {
  y = [0, 0, 0];
  a;
  rng;
  constructor(controlRate, baseHz, seed) {
    this.rng = new Rng(seed);
    this.a = [baseHz, baseHz * 3, baseHz * 9].map((f) => Math.exp(-TAU * f / controlRate));
  }
  step() {
    let s = 0;
    for (let i = 0; i < 3; i++) {
      const a = this.a[i];
      this.y[i] = a * this.y[i] + Math.sqrt(1 - a * a) * this.rng.gauss();
      s += this.y[i] / (i + 1);
    }
    return s / 1.4;
  }
};

// chimera-source/src/engine/airway/network.ts
var Tube = class {
  constructor(index, name, n, first, length) {
    this.index = index;
    this.name = name;
    this.n = n;
    this.first = first;
    this.length = length;
  }
  index;
  name;
  n;
  first;
  length;
  node(i) {
    return this.first + i;
  }
  get firstNode() {
    return this.first;
  }
  get lastNode() {
    return this.first + this.n - 1;
  }
  /** index of the internal branch between node i and i+1 (set at build time) */
  branchBase = -1;
  branch(i) {
    return this.branchBase + i;
  }
};
var KIND_SERIES = 0;
var KIND_PORT = 1;
var AirwayNetwork = class {
  fs;
  T;
  invT;
  tubes = [];
  tubeSpecs = [];
  finalized = false;
  // --- nodes ---
  nNodes = 0;
  p;
  /** current node area (cm²) */
  area;
  areaTarget;
  areaStep;
  /** current minimum (sub-section) area per node: drives kinetic losses and Reynolds numbers */
  amin;
  aminTarget;
  aminStep;
  /** nodes with ≥3 connections get a compliance floor for leapfrog stability */
  isJunction;
  invLsum;
  /** per-sample reciprocal minimum area (jet losses) */
  invAmin;
  /** neighbour lists (CSR) for redistributing squeezed volume of nearly closed nodes */
  nbrStart;
  nbrList;
  spill;
  /** band-limited moving-wall volume source (2-pole low-pass state per node) */
  volSrc1;
  volSrc2;
  volLpCoef = 0;
  /** cut-off of the moving-wall volume source (Hz): articulator-driven flow is sub-audio */
  volumeSourceHz = 60;
  /** below this node area (cm²) displaced volume is pushed into the neighbours */
  squeezeArea = 0.12;
  /** model switches (diagnostics / ablation) */
  enableVolumeSource = true;
  enableJunctionFloor = true;
  energySafe = true;
  /** diagnostics: use the larger kinetic coefficient for both flow directions */
  symmetricKinetic = false;
  /** current section length (cm) */
  dx;
  dxTarget;
  dxStep;
  vol;
  invA;
  flowSum;
  /** external volume-velocity injection per node for the next step (cleared after use) */
  extFlow;
  fixed;
  wallM;
  wallR;
  wallK;
  wallPerim;
  // perimeter factor·2√π (multiply by √A·Δ for wall area)
  wallRad;
  hasWall;
  wallY;
  wallV;
  /** per-node wall volume velocity (telemetry) */
  wallU;
  nodeTube;
  viscF;
  radOf;
  // --- branches ---
  nBranches = 0;
  bA = [];
  bB = [];
  bKind = [];
  portSpecs = [];
  ba;
  bb;
  bk;
  U;
  mom;
  Lprev;
  /** extra series pressure sources (noise, driven sources), cleared each sample */
  psrc;
  /** port branch area (cm²), current */
  portArea;
  portAreaTarget;
  portAreaStep;
  portLen;
  portKin;
  portKex;
  portSlit;
  portHalf;
  portExtraR;
  /** branch "effective" area used for telemetry and Reynolds numbers */
  branchArea;
  // --- radiation ---
  radNodes = [];
  radNodeArr;
  radUL;
  radLprev;
  /** radiated volume velocity of each radiator (telemetry) */
  radU;
  radPrevTotal = 0;
  // --- sources/boundaries ---
  noise = [];
  rng = new Rng(12345);
  /** closure threshold (cm²): below this a branch passes no flow */
  closedArea = 2e-4;
  /** node area floor for volume/compliance (cm²) */
  minNodeArea = 0.02;
  /** global viscous loss scale */
  viscousScale = 1;
  /** reference angular frequency for frequency-independent viscous loss */
  viscousOmega = 2 * Math.PI * 700;
  /** scale on turbulence noise gain */
  noiseScale = 1;
  /** last output sample (radiated pressure derivative) */
  out = 0;
  constructor(fs) {
    this.fs = fs;
    this.T = 1 / fs;
    this.invT = fs;
  }
  addTube(spec) {
    if (this.finalized) throw new Error("network finalized");
    const t = new Tube(this.tubes.length, spec.name, spec.n, this.nNodes, spec.length);
    this.tubes.push(t);
    this.tubeSpecs.push(spec);
    this.nNodes += spec.n;
    t.branchBase = this.bA.length;
    for (let i = 0; i < spec.n - 1; i++) this.pushBranch(t.node(i), t.node(i + 1), KIND_SERIES, null);
    return t;
  }
  /** Connect two nodes with series half-section inertance (e.g. tube end to tube end). */
  connect(a, b) {
    return this.pushBranch(a, b, KIND_SERIES, null);
  }
  /** Connect two nodes through a duct with its own (time-varying) area: glottis, velum port, valves, necks. */
  addPort(a, b, spec) {
    return this.pushBranch(a, b, KIND_PORT, spec);
  }
  /** Add a lumped cavity node (Helmholtz resonator volume) — returns node index. */
  addCavity(name, volume, wall = null) {
    const len = Math.cbrt(volume);
    const t = this.addTube({ name, n: 1, length: len, area: volume / len, wall, perimeterFactor: 1.2 });
    return t.firstNode;
  }
  /** Prescribed-pressure boundary node (lungs, air sacs). Returns node index. */
  addPressureNode(name) {
    const t = this.addTube({ name, n: 1, length: 1, area: 100, wall: null });
    this.pendingFixed.push(t.firstNode);
    return t.firstNode;
  }
  pendingFixed = [];
  /** Attach a radiation load at an open end node. Returns radiator index. */
  addRadiation(node) {
    this.radNodes.push(node);
    return this.radNodes.length - 1;
  }
  pushBranch(a, b, kind, spec) {
    this.bA.push(a);
    this.bB.push(b);
    this.bKind.push(kind);
    this.portSpecs.push(spec);
    return this.bA.length - 1;
  }
  finalize() {
    if (this.finalized) return;
    this.finalized = true;
    const N = this.nNodes;
    const B = this.nBranches = this.bA.length;
    this.p = new Float64Array(N);
    this.area = new Float64Array(N);
    this.areaTarget = new Float64Array(N);
    this.areaStep = new Float64Array(N);
    this.amin = new Float64Array(N);
    this.aminTarget = new Float64Array(N);
    this.aminStep = new Float64Array(N);
    this.isJunction = new Uint8Array(N);
    this.invLsum = new Float64Array(N);
    this.invAmin = new Float64Array(N);
    this.dx = new Float64Array(N);
    this.dxTarget = new Float64Array(N);
    this.dxStep = new Float64Array(N);
    this.vol = new Float64Array(N);
    this.invA = new Float64Array(N);
    this.flowSum = new Float64Array(N);
    this.extFlow = new Float64Array(N);
    this.fixed = new Uint8Array(N);
    this.wallM = new Float64Array(N);
    this.wallR = new Float64Array(N);
    this.wallK = new Float64Array(N);
    this.wallPerim = new Float64Array(N);
    this.wallRad = new Float64Array(N);
    this.hasWall = new Uint8Array(N);
    this.wallY = new Float64Array(N);
    this.wallV = new Float64Array(N);
    this.wallU = new Float64Array(N);
    this.nodeTube = new Int32Array(N);
    this.viscF = new Float64Array(N);
    this.radOf = new Int32Array(N).fill(-1);
    for (const t of this.tubes) {
      const spec = this.tubeSpecs[t.index];
      const dx = spec.length / spec.n;
      for (let i = 0; i < t.n; i++) {
        const k = t.node(i);
        const a = typeof spec.area === "number" ? spec.area : spec.area[i];
        this.area[k] = this.areaTarget[k] = a;
        this.amin[k] = this.aminTarget[k] = a;
        this.dx[k] = this.dxTarget[k] = dx;
        this.nodeTube[k] = t.index;
        this.viscF[k] = spec.viscousFactor ?? 1;
        const w = spec.wall;
        if (w) {
          this.hasWall[k] = 1;
          this.wallM[k] = w.mass;
          this.wallR[k] = w.resistance;
          this.wallK[k] = w.stiffness;
        }
        this.wallPerim[k] = (spec.perimeterFactor ?? 1) * 2 * Math.sqrt(Math.PI);
        this.wallRad[k] = spec.wallRadiation ?? 0;
      }
    }
    for (const k of this.pendingFixed) this.fixed[k] = 1;
    this.ba = Int32Array.from(this.bA);
    this.bb = Int32Array.from(this.bB);
    this.bk = Uint8Array.from(this.bKind);
    this.U = new Float64Array(B);
    this.mom = new Float64Array(B);
    this.Lprev = new Float64Array(B);
    const degree = new Int32Array(N);
    for (let j = 0; j < B; j++) {
      degree[this.ba[j]]++;
      degree[this.bb[j]]++;
    }
    for (let k = 0; k < N; k++) this.isJunction[k] = degree[k] >= 3 ? 1 : 0;
    this.nbrStart = new Int32Array(N + 1);
    for (let k = 0; k < N; k++) this.nbrStart[k + 1] = this.nbrStart[k] + degree[k];
    this.nbrList = new Int32Array(this.nbrStart[N]);
    const fillN = this.nbrStart.slice(0, N);
    for (let j = 0; j < B; j++) {
      this.nbrList[fillN[this.ba[j]]++] = this.bb[j];
      this.nbrList[fillN[this.bb[j]]++] = this.ba[j];
    }
    this.spill = new Float64Array(N);
    this.volSrc1 = new Float64Array(N);
    this.volSrc2 = new Float64Array(N);
    this.volLpCoef = 1 - Math.exp(-2 * Math.PI * this.volumeSourceHz / this.fs);
    this.psrc = new Float64Array(B);
    this.portArea = new Float64Array(B);
    this.portAreaTarget = new Float64Array(B);
    this.portAreaStep = new Float64Array(B);
    this.portLen = new Float64Array(B);
    this.portKin = new Float64Array(B);
    this.portKex = new Float64Array(B);
    this.portSlit = new Float64Array(B);
    this.portHalf = new Uint8Array(B);
    this.portExtraR = new Float64Array(B);
    this.branchArea = new Float64Array(B);
    for (let j = 0; j < B; j++) {
      const s = this.portSpecs[j];
      if (s) {
        this.portArea[j] = this.portAreaTarget[j] = s.area;
        this.portLen[j] = s.length;
        this.portKin[j] = s.kEntrance ?? 0.4;
        this.portKex[j] = s.kExit ?? 1;
        this.portSlit[j] = s.slitWidth ?? 0;
        this.portHalf[j] = s.includeHalfSections === false ? 0 : 1;
        this.portExtraR[j] = s.extraResistance ?? 0;
      }
    }
    this.radNodeArr = Int32Array.from(this.radNodes);
    this.radUL = new Float64Array(this.radNodes.length);
    this.radLprev = new Float64Array(this.radNodes.length);
    this.radU = new Float64Array(this.radNodes.length);
    for (let r = 0; r < this.radNodes.length; r++) this.radOf[this.radNodes[r]] = r;
    for (let k = 0; k < N; k++) {
      const a = Math.max(this.area[k], this.minNodeArea);
      this.vol[k] = a * this.dx[k];
      this.invA[k] = 1 / Math.max(this.area[k], 1e-6);
    }
    this.checkCfl();
  }
  /** Largest stable time step check (warn only). */
  checkCfl() {
    let minDx = Infinity;
    for (let k = 0; k < this.nNodes; k++) if (!this.fixed[k]) minDx = Math.min(minDx, this.dxTarget[k]);
    const cfl = C_SOUND * this.T / minDx;
    return cfl;
  }
  // ---------------------------------------------------------------- control-rate API
  /** Set target areas (and optionally total length) of a tube, reached at the end of the next block. */
  setTubeTargets(t, areas, length, minAreas) {
    for (let i = 0; i < t.n; i++) {
      const a = Math.max(0, areas[i]);
      this.areaTarget[t.node(i)] = a;
      this.aminTarget[t.node(i)] = minAreas ? Math.max(0, Math.min(a, minAreas[i])) : a;
    }
    if (length !== void 0) {
      t.length = length;
      const d = length / t.n;
      for (let i = 0; i < t.n; i++) this.dxTarget[t.node(i)] = d;
    }
  }
  setNodeAreaTarget(node, area) {
    this.areaTarget[node] = Math.max(0, area);
    this.aminTarget[node] = this.areaTarget[node];
  }
  setPortTarget(branch, area) {
    this.portAreaTarget[branch] = Math.max(0, area);
  }
  /** Immediately set a port area (per-sample sources such as the glottis call this every sample). */
  setPortArea(branch, area) {
    this.portArea[branch] = area < 0 ? 0 : area;
    this.portAreaTarget[branch] = this.portArea[branch];
    this.portAreaStep[branch] = 0;
  }
  setFixedPressure(node, p) {
    this.p[node] = p;
  }
  /** Jump the geometry to the current targets immediately (initialisation; no dV/dt transient). */
  snapToTargets() {
    for (let k = 0; k < this.nNodes; k++) {
      this.area[k] = this.areaTarget[k];
      this.amin[k] = this.aminTarget[k];
      this.dx[k] = this.dxTarget[k];
      this.vol[k] = Math.max(this.area[k], this.minNodeArea) * this.dx[k];
      this.invA[k] = 1 / Math.max(this.area[k], 1e-6);
      this.areaStep[k] = this.aminStep[k] = this.dxStep[k] = 0;
    }
    for (let j = 0; j < this.nBranches; j++) {
      if (this.bk[j] === KIND_PORT) {
        this.portArea[j] = this.portAreaTarget[j];
        this.portAreaStep[j] = 0;
      }
    }
  }
  /** Prepare per-sample linear ramps toward the targets over `samples` internal samples. */
  beginBlock(samples) {
    const inv = 1 / Math.max(1, samples);
    let maxP = 0;
    for (let k = 0; k < this.nNodes; k++) {
      this.areaStep[k] = (this.areaTarget[k] - this.area[k]) * inv;
      this.aminStep[k] = (this.aminTarget[k] - this.amin[k]) * inv;
      this.dxStep[k] = (this.dxTarget[k] - this.dx[k]) * inv;
      if (!this.fixed[k]) {
        const ap = Math.abs(this.p[k]);
        if (ap > maxP) maxP = ap;
      }
    }
    if (maxP < 1e-9) {
      let maxU = 0;
      for (let j = 0; j < this.nBranches; j++) maxU = Math.max(maxU, Math.abs(this.U[j]));
      if (maxU < 1e-9) this.flushState();
    }
    for (let j = 0; j < this.nBranches; j++) {
      if (this.bk[j] === KIND_PORT) this.portAreaStep[j] = (this.portAreaTarget[j] - this.portArea[j]) * inv;
    }
  }
  /** Replace the set of turbulence noise sources (called at control rate). */
  setNoiseSources(list) {
    const old = this.noise;
    const next = [];
    for (const s of list) {
      const prev = old.find((o) => o.src === s.src && o.fwd === s.fwd);
      const lpHz = s.lowpassHz ?? 7e3;
      const hpHz = s.highpassHz ?? 400;
      next.push({
        src: s.src,
        fwd: s.fwd,
        bwd: s.bwd,
        gain: s.gain,
        reFactor: 0,
        hp: prev?.hp ?? 0,
        lp1: prev?.lp1 ?? 0,
        lp2: prev?.lp2 ?? 0,
        lpCoef: 1 - Math.exp(-2 * Math.PI * lpHz / this.fs),
        hpCoef: Math.exp(-2 * Math.PI * hpHz / this.fs),
        level: 0
      });
    }
    this.noise = next;
  }
  flushState() {
    for (let k = 0; k < this.nNodes; k++) {
      if (!this.fixed[k]) this.p[k] = 0;
      this.wallV[k] = 0;
      if (Math.abs(this.wallY[k]) < 1e-12) this.wallY[k] = 0;
    }
    this.U.fill(0);
    this.mom.fill(0);
    this.radUL.fill(0);
  }
  get noiseSources() {
    return this.noise;
  }
  // ---------------------------------------------------------------- per-sample step
  /** Advance one internal sample. Returns radiated pressure (arbitrary units ∝ dU_rad/dt). */
  step() {
    const N = this.nNodes;
    const B = this.nBranches;
    const T2 = this.T;
    const invT = this.invT;
    const p = this.p;
    const area = this.area;
    const amin = this.amin;
    const dx = this.dx;
    const invA = this.invA;
    const vol = this.vol;
    const flowSum = this.flowSum;
    const minA = this.minNodeArea;
    const isJ = this.isJunction;
    const invLsum = this.invLsum;
    const sq = this.squeezeArea;
    const inj = this.spill;
    const volOn = this.enableVolumeSource;
    if (volOn) inj.fill(0);
    let anySpill = false;
    for (let k = 0; k < N; k++) {
      let a = area[k] + this.areaStep[k];
      if (a < 0) a = 0;
      area[k] = a;
      let am = amin[k] + this.aminStep[k];
      if (am < 0) am = 0;
      const amk = am > a ? a : am;
      amin[k] = amk;
      const d = dx[k] += this.dxStep[k];
      invA[k] = 1 / (a > 1e-6 ? a : 1e-6);
      this.invAmin[k] = 1 / (amk > 1e-6 ? amk : 1e-6);
      const v2 = (a > minA ? a : minA) * d;
      if (volOn) {
        const raw = -(v2 - vol[k]) * invT;
        const ae = amin[k] < a ? amin[k] : a;
        if (raw !== 0 && ae < sq) {
          const t = ae / sq;
          const keep = t * t * (3 - 2 * t);
          inj[k] += raw * keep;
          const sp = raw * (1 - keep);
          const s0 = this.nbrStart[k], s1 = this.nbrStart[k + 1];
          let nOpen = 0;
          for (let e = s0; e < s1; e++) {
            const m = this.nbrList[e];
            if (Math.min(area[m], amin[m]) >= sq || this.aminTarget[m] >= sq) nOpen++;
          }
          if (nOpen > 0) {
            const share = sp / nOpen;
            for (let e = s0; e < s1; e++) {
              const m = this.nbrList[e];
              if (Math.min(area[m], amin[m]) >= sq || this.aminTarget[m] >= sq) inj[m] += share;
            }
          }
          anySpill = true;
        } else inj[k] += raw;
      }
      vol[k] = v2;
      invLsum[k] = 0;
      flowSum[k] = this.extFlow[k];
      this.extFlow[k] = 0;
    }
    void anySpill;
    if (volOn) {
      const c2 = this.volLpCoef;
      for (let k = 0; k < N; k++) {
        const s1 = this.volSrc1[k] += c2 * (inj[k] - this.volSrc1[k]);
        flowSum[k] += this.volSrc2[k] += c2 * (s1 - this.volSrc2[k]);
      }
    }
    const psrc = this.psrc;
    psrc.fill(0);
    if (this.noise.length) this.computeNoise();
    const ba = this.ba;
    const bb = this.bb;
    const bk = this.bk;
    const U = this.U;
    const mom = this.mom;
    const Lprev = this.Lprev;
    const visc = Math.sqrt(RHO * MU * this.viscousOmega / 2) * this.viscousScale;
    const closed = this.closedArea;
    const halfRho = 0.5 * RHO;
    for (let j = 0; j < B; j++) {
      const a = ba[j];
      const b = bb[j];
      let L;
      let R;
      let kf;
      let kb;
      let aEff;
      if (bk[j] === KIND_SERIES) {
        const Aa = area[a];
        const Ab = area[b];
        const ma = amin[a];
        const mb = amin[b];
        aEff = ma < mb ? ma : mb;
        if ((Aa < Ab ? Aa : Ab) < closed || aEff < closed) {
          U[j] = 0;
          mom[j] = 0;
          this.branchArea[j] = aEff;
          continue;
        }
        const ia = invA[a];
        const ib = invA[b];
        L = halfRho * (dx[a] * ia + dx[b] * ib);
        R = 0.5 * visc * (this.wallPerim[a] * dx[a] * Math.sqrt(Aa) * ia * ia * this.viscF[a] + this.wallPerim[b] * dx[b] * Math.sqrt(Ab) * ib * ib * this.viscF[b]);
        const ima = this.invAmin[a], imb = this.invAmin[b];
        const ef = ima - ib;
        const eb = imb - ia;
        kf = ef > 0 ? halfRho * ef * ef : 0;
        kb = eb > 0 ? halfRho * eb * eb : 0;
        const cf = imb - ia;
        const cb = ima - ib;
        if (cf > 0) kf += 0.1 * halfRho * cf * cf;
        if (cb > 0) kb += 0.1 * halfRho * cb * cb;
      } else {
        let Ap = this.portArea[j] += this.portAreaStep[j];
        if (Ap < 0) Ap = this.portArea[j] = 0;
        aEff = Ap;
        if (Ap < closed) {
          U[j] = 0;
          mom[j] = 0;
          this.branchArea[j] = Ap;
          continue;
        }
        const ip = 1 / Ap;
        const len = this.portLen[j];
        L = RHO * len * ip;
        if (this.portHalf[j]) L += halfRho * (dx[a] * invA[a] + dx[b] * invA[b]);
        const w = this.portSlit[j];
        if (w > 0) R = 12 * MU * len * w * w * ip * ip * ip;
        else R = visc * 2 * Math.sqrt(Math.PI) * len * Math.sqrt(Ap) * ip * ip;
        R += this.portExtraR[j];
        const exF = ip - invA[b];
        const exB = ip - invA[a];
        const kin = this.portKin[j] * halfRho * ip * ip;
        kf = kin + this.portKex[j] * halfRho * (exF > 0 ? exF * exF : 0);
        kb = kin + this.portKex[j] * halfRho * (exB > 0 ? exB * exB : 0);
      }
      this.branchArea[j] = aEff;
      if (this.symmetricKinetic) {
        const km = kf > kb ? kf : kb;
        kf = km;
        kb = km;
      }
      const Lp = Lprev[j];
      const m0 = this.energySafe && L < Lp ? L * U[j] : mom[j];
      const c2 = p[a] - p[b] + psrc[j] + m0 * invT;
      const bq = L * invT + R;
      let u;
      if (c2 >= 0) {
        u = kf > 0 ? 2 * c2 / (bq + Math.sqrt(bq * bq + 4 * kf * c2)) : c2 / bq;
      } else {
        u = kb > 0 ? 2 * c2 / (bq + Math.sqrt(bq * bq - 4 * kb * c2)) : c2 / bq;
      }
      U[j] = u;
      mom[j] = L * u;
      Lprev[j] = L;
      flowSum[a] -= u;
      flowSum[b] += u;
      if (isJ[a] | isJ[b]) {
        const il = 1 / L;
        invLsum[a] += il;
        invLsum[b] += il;
      }
    }
    const wallU = this.wallU;
    const hasWall = this.hasWall, wallM = this.wallM, wallR = this.wallR, wallK = this.wallK;
    const wallV = this.wallV, wallY = this.wallY, wallRad = this.wallRad;
    let wallRadSum = 0;
    for (let k = 0; k < N; k++) {
      if (!hasWall[k]) continue;
      const m = wallM[k];
      const r = wallR[k];
      const v2 = ((m * invT - 0.5 * r) * wallV[k] + p[k] - wallK[k] * wallY[k]) / (m * invT + 0.5 * r);
      wallV[k] = v2;
      wallY[k] += T2 * v2;
      const a = area[k] > minA ? area[k] : minA;
      const uw = this.wallPerim[k] * Math.sqrt(a) * dx[k] * v2;
      wallU[k] = uw;
      flowSum[k] -= uw;
      wallRadSum += uw * wallRad[k];
    }
    const radUL = this.radUL;
    const T22 = T2 * T2;
    let radTotal = wallRadSum;
    const cl = this.closedArea;
    for (let k = 0; k < N; k++) {
      if (this.fixed[k]) continue;
      if (area[k] < cl || amin[k] < cl) {
        const rr = this.radOf[k];
        if (rr >= 0) {
          p[k] *= 0.98;
        } else {
          let sum = 0, cnt = 0;
          for (let e = this.nbrStart[k]; e < this.nbrStart[k + 1]; e++) {
            const m = this.nbrList[e];
            if (area[m] >= cl && amin[m] >= cl) {
              sum += p[m];
              cnt++;
            }
          }
          if (cnt > 0) p[k] += 0.02 * (sum / cnt - p[k]);
        }
        if (rr >= 0) {
          radUL[rr] *= 0.995;
          this.radU[rr] = radUL[rr];
          radTotal += radUL[rr];
        }
        continue;
      }
      let C = vol[k] / RHO_C2;
      if (isJ[k] && this.enableJunctionFloor) {
        const cMin = T22 * invLsum[k] / 2.4;
        if (C < cMin) C = cMin;
      }
      const r = this.radOf[k];
      if (r < 0) {
        p[k] += T2 / C * flowSum[k];
      } else {
        const a = area[k] > 1e-4 ? area[k] : 1e-4;
        const Lr = 8 * RHO / (3 * Math.PI * Math.sqrt(Math.PI * a));
        const Rr = 128 * RHO * C_SOUND / (9 * Math.PI * Math.PI * a);
        const pOld = p[k];
        const Lp = this.radLprev[r];
        let ulPrev = radUL[r];
        if (Lp > 0 && Lr > Lp) ulPrev *= Lp / Lr;
        this.radLprev[r] = Lr;
        const h = T2 / (2 * Lr);
        const g = 0.5 / Rr;
        const pNew = (pOld * (C * invT - 0.5 * h - g) + flowSum[k] - ulPrev) / (C * invT + 0.5 * h + g);
        p[k] = pNew;
        const ul = ulPrev + h * (pOld + pNew);
        radUL[r] = ul;
        const ur = 0.5 * (ulPrev + ul) + g * (pNew + pOld);
        this.radU[r] = ur;
        radTotal += ur;
      }
    }
    const out = (radTotal - this.radPrevTotal) * invT;
    this.radPrevTotal = radTotal;
    this.out = out;
    return out;
  }
  computeNoise() {
    const U = this.U;
    const psrc = this.psrc;
    const rng = this.rng;
    const scale2 = this.noiseScale * Math.sqrt(96e3 / this.fs);
    const sat = 12e3 * 12e3 - RE_CRIT * RE_CRIT;
    for (let i = 0; i < this.noise.length; i++) {
      const s = this.noise[i];
      const a = this.branchArea[s.src];
      const u = U[s.src];
      let amp = 0;
      if (a > this.closedArea) {
        const re = Math.abs(u) * 2 / (NU * Math.sqrt(Math.PI * a));
        if (re > RE_CRIT) {
          const x = re * re - RE_CRIT * RE_CRIT;
          amp = s.gain * scale2 * x / (1 + x / sat);
        }
      }
      const w = rng.bipolar() * 1.732;
      s.hp += (1 - s.hpCoef) * (w - s.hp);
      const hpOut = w - s.hp;
      s.lp1 += s.lpCoef * (hpOut - s.lp1);
      s.lp2 += s.lpCoef * (s.lp1 - s.lp2);
      s.level = amp;
      if (amp === 0) continue;
      const v2 = amp * s.lp2;
      if (u >= 0) psrc[s.fwd] += v2;
      else psrc[s.bwd] -= v2;
    }
  }
  /** Total radiated volume velocity of radiator r. */
  radiatedFlow(r) {
    return this.radU[r];
  }
  /**
   * Linearised element values at the *target* geometry (what the next block ramps to), for
   * frequency-domain analysis. Same formulas as step(); kinetic losses are omitted (they
   * vanish for small signals about zero mean flow).
   */
  linearElements() {
    const N = this.nNodes;
    const B = this.nBranches;
    const visc = Math.sqrt(RHO * MU * this.viscousOmega / 2) * this.viscousScale;
    const A = this.areaTarget;
    const dx = this.dxTarget;
    const L = new Float64Array(B);
    const R = new Float64Array(B);
    const open = new Uint8Array(B);
    for (let j = 0; j < B; j++) {
      const a = this.ba[j];
      const b = this.bb[j];
      const ia = 1 / Math.max(A[a], 1e-6);
      const ib = 1 / Math.max(A[b], 1e-6);
      if (this.bk[j] === KIND_SERIES) {
        if (Math.min(A[a], A[b]) < this.closedArea) continue;
        open[j] = 1;
        L[j] = 0.5 * RHO * (dx[a] * ia + dx[b] * ib);
        R[j] = 0.5 * visc * (this.wallPerim[a] * dx[a] * Math.sqrt(A[a]) * ia * ia * this.viscF[a] + this.wallPerim[b] * dx[b] * Math.sqrt(A[b]) * ib * ib * this.viscF[b]);
      } else {
        const Ap = this.portAreaTarget[j];
        if (Ap < this.closedArea) continue;
        open[j] = 1;
        const ip = 1 / Ap;
        const len = this.portLen[j];
        L[j] = RHO * len * ip + (this.portHalf[j] ? 0.5 * RHO * (dx[a] * ia + dx[b] * ib) : 0);
        const w = this.portSlit[j];
        R[j] = (w > 0 ? 12 * MU * len * w * w * ip * ip * ip : visc * 2 * Math.sqrt(Math.PI) * len * Math.sqrt(Ap) * ip * ip) + this.portExtraR[j];
      }
    }
    const C = new Float64Array(N);
    const wallArea = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      const a = Math.max(A[k], this.minNodeArea);
      C[k] = a * dx[k] / RHO_C2;
      wallArea[k] = this.hasWall[k] ? this.wallPerim[k] * Math.sqrt(a) * dx[k] : 0;
    }
    return {
      nNodes: N,
      nBranches: B,
      a: this.ba,
      b: this.bb,
      L,
      R,
      open,
      C,
      wallArea,
      wallM: this.wallM,
      wallR: this.wallR,
      wallK: this.wallK,
      wallRad: this.wallRad,
      fixed: this.fixed,
      radNodes: this.radNodeArr,
      radArea: Float64Array.from(this.radNodeArr, (k) => Math.max(A[k], 1e-4))
    };
  }
  /** Tube index of a node. */
  tubeOfNode(node) {
    return this.nodeTube[node];
  }
  /** Reset all acoustic state. */
  reset() {
    this.p.fill(0);
    this.U.fill(0);
    this.mom.fill(0);
    this.Lprev.fill(0);
    this.wallY.fill(0);
    this.wallV.fill(0);
    this.radUL.fill(0);
    this.radLprev.fill(0);
    this.radPrevTotal = 0;
  }
};

// chimera-source/src/engine/anatomy/geom.ts
var v = (x, y) => ({ x, y });
var add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
var sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
var scale = (a, s) => ({ x: a.x * s, y: a.y * s });
var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var norm = (a) => {
  const l = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / l, y: a.y / l };
};
var lerpV = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
var polar = (c2, r, ang) => ({ x: c2.x + r * Math.cos(ang), y: c2.y + r * Math.sin(ang) });
var rotateAbout = (p, c2, ang) => {
  const s = Math.sin(ang), co = Math.cos(ang);
  const dx = p.x - c2.x, dy = p.y - c2.y;
  return { x: c2.x + dx * co - dy * s, y: c2.y + dx * s + dy * co };
};
var Polyline = class {
  xs = [];
  ys = [];
  push(p) {
    this.xs.push(p.x);
    this.ys.push(p.y);
    return this;
  }
  pushXY(x, y) {
    this.xs.push(x);
    this.ys.push(y);
    return this;
  }
  append(pts, skipFirst = false) {
    for (let i = skipFirst ? 1 : 0; i < pts.length; i++) this.push(pts[i]);
    return this;
  }
  get length() {
    return this.xs.length;
  }
  point(i) {
    return { x: this.xs[i], y: this.ys[i] };
  }
  toArray() {
    return this.xs.map((x, i) => ({ x, y: this.ys[i] }));
  }
  clear() {
    this.xs.length = 0;
    this.ys.length = 0;
  }
};
function rayPolyline(ox, oy, dx, dy, pl, tMin, tMax, out) {
  let n = 0;
  const xs = pl.xs, ys = pl.ys;
  for (let i = 0; i < xs.length - 1; i++) {
    const t = crossingT(ox, oy, dx, dy, xs[i], ys[i], xs[i + 1], ys[i + 1]);
    if (t >= tMin && t <= tMax && n < out.length) out[n++] = t;
  }
  return n;
}
function crossingT(ox, oy, dx, dy, ax, ay, bx, by) {
  const sa = dx * (ay - oy) - dy * (ax - ox) >= 0;
  const sb = dx * (by - oy) - dy * (bx - ox) >= 0;
  if (sa === sb) return NaN;
  const ex = bx - ax, ey = by - ay;
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-15) return NaN;
  return ((ax - ox) * ey - (ay - oy) * ex) / den;
}
function rayCrossings(ox, oy, dx, dy, pl, tMin, tMax, outT, exit) {
  let n = 0;
  const xs = pl.xs, ys = pl.ys;
  for (let i = 0; i < xs.length - 1; i++) {
    const t = crossingT(ox, oy, dx, dy, xs[i], ys[i], xs[i + 1], ys[i + 1]);
    if (t >= tMin && t <= tMax && n < outT.length) {
      outT[n] = t;
      exit[n] = dx * (ys[i + 1] - ys[i]) - dy * (xs[i + 1] - xs[i]) < 0 ? 1 : 0;
      n++;
    }
  }
  return n;
}
function bezier3(p0, p1, p2, p3, count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, c2 = 3 * u * t * t, d = t * t * t;
    pts.push({ x: a * p0.x + b * p1.x + c2 * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c2 * p2.y + d * p3.y });
  }
  return pts;
}
function bezier2(p0, p1, p2, count) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const u = 1 - t;
    pts.push({ x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y });
  }
  return pts;
}
function arc(c2, r, a0, a1, count) {
  const pts = [];
  for (let i = 0; i < count; i++) pts.push(polar(c2, r, a0 + (a1 - a0) * i / (count - 1)));
  return pts;
}
function catmullRom(pts, per) {
  if (pts.length < 3) return pts.slice();
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function tangentAngle(c2, r, p, upper) {
  const d = dist(c2, p);
  if (d <= r * 1.0001) return null;
  const base = Math.atan2(p.y - c2.y, p.x - c2.x);
  const off = Math.acos(r / d);
  return upper ? base + off : base - off;
}

// chimera-source/src/engine/anatomy/human.ts
var BODY_MALE = { name: "Adult male", scale: 1, pharynx: 1, tongueRadius: 2.25, lipWidth: 4.6 };
var BODY_FEMALE = { name: "Adult female", scale: 0.9, pharynx: 0.88, tongueRadius: 2.2, lipWidth: 4.4 };
var NEUTRAL = {
  jaw: 0.6,
  tbX: 2.9,
  tbY: 6.85,
  ttX: 6.45,
  ttY: 7.3,
  ttCurl: 0,
  root: 0,
  lipAp: 0.7,
  lipProt: 0.2,
  lipWidth: 0.5,
  labiodental: 0,
  velum: -0.15,
  larynx: 0,
  epilarynx: 0,
  ventricular: 0,
  lateral: 0,
  dorsum: 0
};
function restTip(jaw, tbX, tbY) {
  const cx = -2.5, cy = 10.5;
  const px = 6.45, py = 7.35;
  const ang = -jaw / 9.84;
  const dx = px - cx, dy = py - cy;
  const x = cx + dx * Math.cos(ang) - dy * Math.sin(ang);
  const y = cy + dx * Math.sin(ang) + dy * Math.cos(ang);
  return { x: x + 0.3 * (tbX - NEUTRAL.tbX), y: y + 0.35 * (tbY - NEUTRAL.tbY) };
}
var DEG = Math.PI / 180;
var ARC_POINTS = 32;
var HumanVocalTract = class {
  body;
  k;
  // scale
  // fixed landmarks (scaled)
  pharWall;
  palate;
  pns;
  condyle;
  polarC;
  polarC2;
  tmpT = new Array(64);
  crossT = new Array(64);
  crossExit = new Uint8Array(64);
  /** signed closest approach (cm) of tongue tip / dorsum to the oral roof in the last frame */
  contactTip = 1;
  contactBody = 1;
  /** unit normals at the contacts, pointing from the roof into the airway (body coords) */
  contactTipN = { x: 0, y: -1 };
  contactBodyN = { x: 0, y: -1 };
  /** area-law coefficients per region [α, β] */
  areaLaw = {
    pharynx: [2, 1.4],
    oral: [2.6, 1.4],
    front: [2, 1.4]
  };
  constructor(body = BODY_MALE) {
    this.body = body;
    this.k = body.scale;
    const P = (x, y) => this.P(x, y);
    this.pharWall = catmullRom([P(-1, -1.5), P(-1.1, 1.5), P(-1.2, 3.6), P(-1.3, 5.6), P(-1.38, 7.5), P(-1.33, 8.9), P(-1.05, 10.1), P(-0.45, 10.9), P(0.4, 11.3)], 4);
    this.pns = P(1, 9.75);
    this.palate = catmullRom([P(1, 9.6), P(1.8, 9.92), P(2.7, 10.18), P(3.6, 10.3), P(4.4, 10.25), P(5.1, 10.05), P(5.7, 9.72), P(6.15, 9.36), P(6.5, 9.05), P(6.78, 8.7), P(6.98, 8.3), P(7.12, 7.95)], 3);
    this.condyle = P(-2.5, 10.5);
    this.polarC = P(2.6, 6.95);
    this.polarC2 = P(5, 6.85);
  }
  /**
   * Template point → body coordinates. The oral region (x > 0.5) is compressed by 0.86 so the
   * template's landmarks give a ≈17.5 cm neutral tract; the pharynx (y < 7) is shortened by the
   * body's pharynx factor; everything is scaled by the body size.
   */
  P(x, y) {
    const k = this.k;
    const ph = this.body.pharynx;
    const xx = x > 0.5 ? 0.5 + (x - 0.5) * 0.86 : x;
    const yy = y < 7 ? 7 - (7 - y) * ph : y;
    return { x: xx * k, y: yy * k };
  }
  /** Inverse of P(): body coordinates → template coordinates (for direct manipulation). */
  unP(x, y) {
    const k = this.k;
    const ph = this.body.pharynx;
    let xx = x / k;
    let yy = y / k;
    if (xx > 0.5) xx = 0.5 + (xx - 0.5) / 0.86;
    if (yy < 7) yy = 7 - (7 - yy) / ph;
    return { x: xx, y: yy };
  }
  get scale() {
    return this.k;
  }
  compute(a) {
    const k = this.k;
    const P = (x, y) => this.P(x, y);
    const lar = a.larynx * k;
    const glottis = add(P(0, 0), v(0, lar));
    const jawRef = P(6.95, 7.75);
    const jawR = dist(this.condyle, jawRef);
    const phi = -clamp(a.jaw, -0.2, 3) * k / jawR;
    const J = (x, y) => rotateAbout(P(x, y), this.condyle, phi);
    const vOpen = clamp(a.velum / 1.2, 0, 1);
    const vAng = (194 + 46 * vOpen) * DEG;
    const vLen = 2.8 * k;
    const vel = [];
    const velOral = [];
    const velNasal = [];
    for (let i = 0; i <= 10; i++) {
      const s2 = i / 10;
      const sag = Math.sin(s2 * Math.PI) * k * (0.3 * vOpen - 0.12);
      const c2 = add(polar(this.pns, vLen * s2, vAng), { x: 0, y: -sag });
      const nrm = { x: -Math.sin(vAng), y: Math.cos(vAng) };
      const th = (0.48 - 0.2 * s2) * k;
      velOral.push(add(c2, scale(nrm, th)));
      velNasal.push(sub(c2, scale(nrm, th)));
      vel.push(c2);
    }
    const pal0 = this.palate[0];
    for (let i = 0; i < velOral.length; i++) {
      const u = i / 10 / 0.35;
      if (u < 1) velOral[i] = lerpV(velOral[i], pal0, (1 - u) * (1 - u));
    }
    const uvula = vel[vel.length - 1];
    const outer = new Polyline();
    const uvY = velOral[velOral.length - 1].y - 0.3 * k;
    for (let i = 0; i < this.pharWall.length; i++) {
      const p = this.pharWall[i];
      if (p.y < uvY) {
        outer.push(p);
        continue;
      }
      if (i > 0) {
        const a2 = this.pharWall[i - 1];
        outer.push(lerpV(a2, p, clamp((uvY - a2.y) / Math.max(1e-9, p.y - a2.y), 0, 1)));
      }
      break;
    }
    const roofStart = outer.length;
    for (let i = velOral.length - 1; i >= 0; i--) outer.push(velOral[i]);
    outer.append(this.palate, true);
    const roofEnd = outer.length - 1;
    const prot = clamp(a.lipProt, -0.2, 1.6) * k;
    const spreadW = clamp(a.lipWidth, 0, 1);
    const yMid = (7.85 - 0.3 * a.jaw) * k;
    const lab = clamp(a.labiodental, 0, 1);
    const ap = a.lipAp * k;
    const lipFrontX = P(8.15 + 0.12 * (1 - spreadW), 0).x + prot * 0.95;
    let ulEdge = v(lipFrontX - 0.15 * k, yMid + ap * 0.35 + lab * 0.35 * k);
    let llEdge = v(lipFrontX - 0.25 * k, yMid - ap * 0.65);
    if (lab > 0) {
      const incisor = this.palate[this.palate.length - 1];
      const target = v(incisor.x + 0.05 * k, incisor.y - Math.max(a.lipAp * k, -0.1));
      llEdge = lerpV(llEdge, target, lab);
      ulEdge = lerpV(ulEdge, v(incisor.x + 0.55 * k, incisor.y + 0.45 * k), lab * 0.7);
    }
    const ulBase = P(7.32, 8.35);
    const upperLipIn = bezier3(ulBase, add(ulBase, v(0.3 * k + prot * 0.4, 0.05 * k)), add(ulEdge, v(-0.35 * k, 0.12 * k)), ulEdge, 7);
    outer.append(upperLipIn);
    const r = this.body.tongueRadius * k;
    const B = this.P(a.tbX, a.tbY);
    const B0 = P(NEUTRAL.tbX, NEUTRAL.tbY);
    const vallecula = add(P(0.75, 3.3), v(0.45 * (B.x - B0.x) + a.root * k, 0.3 * (B.y - B0.y) + 0.55 * lar));
    const epiBase = add(P(0.3, 2.4), v(0, lar));
    const epiTip = add(P(0, 4.5), v(0.35 * (vallecula.x - 0.75 * k), lar * 0.8 + 0.15 * (B.y - B0.y)));
    const thB = 200 * DEG;
    const pB = polar(B, r, thB);
    const tanB = v(Math.sin(thB), -Math.cos(thB));
    const hR = dist(vallecula, pB) / 3;
    const root = bezier3(vallecula, add(vallecula, v(0.08 * k, hR)), sub(pB, scale(tanB, hR)), pB, 9);
    let T2 = this.P(a.ttX, a.ttY);
    const dT = dist(T2, B);
    if (dT < r * 1.05) T2 = add(B, scale(norm(sub(T2, B)), r * 1.05));
    let thF = tangentAngle(B, r, T2, true);
    if (thF === null) thF = Math.atan2(T2.y - B.y, T2.x - B.x);
    while (thF > thB) thF -= 2 * Math.PI;
    while (thF < thB - 2 * Math.PI) thF += 2 * Math.PI;
    const arcPts = arc(B, r, thB, thF, ARC_POINTS);
    const pF = arcPts[arcPts.length - 1];
    const tanF = v(Math.sin(thF), -Math.cos(thF));
    const bl = dist(pF, T2);
    const curl = clamp(a.ttCurl, 0, 1);
    const ctrl = add(add(pF, scale(tanF, bl * 0.5)), v(0, (0.18 + 0.5 * curl) * k));
    const blade = bezier2(pF, ctrl, T2, 7);
    if (a.dorsum > 0) {
      const x0 = B.x, x1 = T2.x;
      const dip = (p) => {
        const u = (p.x - x0) / Math.max(1e-6, x1 - x0);
        if (u <= 0 || u >= 1) return p;
        const w = Math.sin(Math.PI * Math.pow(u, 0.8));
        return add(p, v(0, -a.dorsum * 0.9 * k * w * w));
      };
      for (let i = 0; i < arcPts.length; i++) arcPts[i] = dip(arcPts[i]);
      for (let i = 1; i < blade.length - 1; i++) blade[i] = dip(blade[i]);
    }
    const fren = J(5.7, 6.15);
    const under = bezier2(T2, add(T2, v(-0.3 * k - curl * 0.4 * k, -0.6 * k)), fren, 6);
    const floor = [fren, J(6.2, 6.25), J(6.45, 6.55)];
    const liTip = J(6.95, 7.75);
    const lowerTeethPts = [J(6.45, 6.55), J(6.72, 7.15), liTip, J(7.12, 7.45)];
    const llBase = J(7.12, 7.45);
    const lowerLipIn = bezier3(llBase, add(llBase, v(0.25 * k + prot * 0.3, -0.05 * k)), add(llEdge, v(-0.3 * k, -0.12 * k)), llEdge, 7);
    const inner = new Polyline();
    inner.push(epiBase).push(epiTip);
    const yRoot = epiTip.y + 0.05 * k;
    const back = [...root, ...arcPts.slice(1)];
    let start = back.findIndex((q) => q.y > yRoot);
    if (start < 0) start = back.length - 1;
    else if (start > 0) {
      const a2 = back[start - 1], b = back[start];
      inner.push(lerpV(a2, b, clamp((yRoot - a2.y) / Math.max(1e-9, b.y - a2.y), 0, 1)));
    }
    if (start < root.length) {
      for (let i = start; i < root.length; i++) inner.push(root[i]);
      inner.append(arcPts, true);
    } else inner.append(arcPts.slice(start - root.length + 1), true);
    inner.append(blade, true);
    inner.append(under, true);
    inner.append(floor, true);
    inner.append(lowerTeethPts, true);
    inner.append(lowerLipIn);
    const grid = [];
    const tmp = this.tmpT;
    const yEpiTop = glottis.y + 2.4 * k * this.body.pharynx;
    const yPharTop = this.polarC.y;
    const nPh = 12;
    const crossT = this.crossT, crossExit = this.crossExit;
    const fanInner = (o, dir, tOut) => {
      const n = rayCrossings(o.x, o.y, dir.x, dir.y, inner, 0, tOut + 1.5 * k, crossT, crossExit);
      for (let i2 = 1; i2 < n; i2++) {
        const t = crossT[i2], e = crossExit[i2];
        let j = i2 - 1;
        while (j >= 0 && crossT[j] > t) {
          crossT[j + 1] = crossT[j];
          crossExit[j + 1] = crossExit[j];
          j--;
        }
        crossT[j + 1] = t;
        crossExit[j + 1] = e;
      }
      let tIn, i = 0;
      if (n > 0 && crossExit[0] === 1) {
        tIn = crossT[0];
        i = 1;
      } else {
        const back2 = 2.5 * k;
        const nBack = rayPolyline(o.x, o.y, -dir.x, -dir.y, inner, 0, back2, tmp);
        let tb = back2;
        for (let q = 0; q < nBack; q++) tb = Math.min(tb, tmp[q]);
        tIn = -tb;
      }
      let tissue = 0;
      for (; i < n && crossT[i] < tOut; i++) {
        if (crossExit[i] === 1) continue;
        const b = i + 1 < n ? crossT[i + 1] : tOut + 1.5 * k;
        tissue += Math.min(b, tOut) - crossT[i];
        i++;
      }
      return tIn + tissue;
    };
    const measure = (o, dir, maxLen, fan = false) => {
      const nOut = rayPolyline(o.x, o.y, dir.x, dir.y, outer, 0, maxLen, tmp);
      if (nOut === 0) return null;
      let tOut = Infinity;
      for (let i = 0; i < nOut; i++) tOut = Math.min(tOut, tmp[i]);
      let tIn;
      if (fan) tIn = fanInner(o, dir, tOut);
      else {
        const nIn = rayPolyline(o.x, o.y, dir.x, dir.y, inner, 0, tOut + 1.5 * k, tmp);
        tIn = -Infinity;
        for (let i = 0; i < nIn; i++) if (tmp[i] > tIn && tmp[i] < tOut + 1.5 * k) tIn = tmp[i];
        if (tIn === -Infinity) tIn = Math.max(0, tOut - 3.5 * k);
      }
      const d = Math.max(0, tOut - tIn);
      const pIn = add(o, scale(dir, Math.min(tIn, tOut)));
      const pOut = add(o, scale(dir, tOut));
      return { inner: pIn, outer: pOut, d };
    };
    for (let i = 0; i < nPh; i++) {
      const y = lerp(yEpiTop + 0.12 * k, yPharTop, i / nPh);
      const m = measure(v(4.6 * k, y), v(-1, 0), 9 * k);
      if (m) grid.push({ ...m, mid: lerpV(m.inner, m.outer, 0.5), area: 0, s: 0, ray: m.d, region: 1 });
    }
    const nRad = 30;
    let splitIndex = -1;
    for (let i = 0; i <= nRad; i++) {
      const t = i / nRad;
      const ang = lerp(180, 36, t) * DEG;
      const w = t < 0.45 ? 0 : (t - 0.45) / 0.55;
      const c2 = lerpV(this.polarC, this.polarC2, w * w * (3 - 2 * w));
      const dir = v(Math.cos(ang), Math.sin(ang));
      const m = measure(c2, dir, 8 * k, true);
      if (!m) continue;
      if (splitIndex < 0 && ang <= 150 * DEG) splitIndex = grid.length;
      grid.push({ ...m, mid: lerpV(m.inner, m.outer, 0.5), area: 0, s: 0, ray: m.d, region: splitIndex < 0 ? 1 : 2 });
    }
    const incisorTip = this.palate[this.palate.length - 1];
    const xStart = incisorTip.x + 0.03 * k;
    const xEnd = Math.max(xStart + 0.3 * k, Math.min(ulEdge.x, llEdge.x) - 0.04 * k);
    const nFr = 6;
    const lipW = (1.1 + (this.body.lipWidth - 1.1) * spreadW) * k;
    const teethIdx = grid.length;
    for (let i = 0; i < nFr; i++) {
      const x = lerp(xStart, xEnd, i / (nFr - 1));
      const m = measure(v(x, 4 * k), v(0, 1), 8 * k);
      if (!m) continue;
      grid.push({ ...m, mid: lerpV(m.inner, m.outer, 0.5), area: 0, s: 0, ray: m.d, region: 3 });
    }
    const roof = { xs: outer.xs.slice(roofStart, roofEnd + 1), ys: outer.ys.slice(roofStart, roofEnd + 1) };
    const cum = new Float64Array(roof.xs.length);
    for (let i = 1; i < roof.xs.length; i++) cum[i] = cum[i - 1] + Math.hypot(roof.xs[i] - roof.xs[i - 1], roof.ys[i] - roof.ys[i - 1]);
    const tipPts = [...blade.slice(2), ...under.slice(1, 3)];
    const tipC = closestApproach(roof, cum, tipPts);
    const bodyC = closestApproach(roof, cum, arcPts);
    this.contactTip = tipC.d;
    this.contactBody = bodyC.d;
    this.contactTipN = tipC.n;
    this.contactBodyN = bodyC.n;
    {
      const outl = [...root, ...arcPts.slice(1), ...blade.slice(1), ...under.slice(1), ...floor.slice(1), root[0]];
      const tongueOutline = { xs: outl.map((q) => q.x), ys: outl.map((q) => q.y) };
      const tongueGap = (x, y) => signedGap(tongueOutline, x, y);
      const press = 1 - smoothstep(-0.06 * k, 0, Math.min(tipC.d, bodyC.d));
      const half = 0.1 * k * (1 + press);
      const roofLen = cum[cum.length - 1];
      for (const g of grid) {
        if (g.region === 0) continue;
        const pr = projectOn(roof, cum, g.outer.x, g.outer.y);
        const onRoof = 1 - smoothstep(0.15 * k, 0.25 * k, pr.dist);
        if (onRoof <= 0) continue;
        let dc = tongueGap(g.outer.x, g.outer.y);
        if (dc - half <= 0.6 * k)
          for (const f of [-1, -0.5, 0.5, 1]) {
            const q = pointAlong(roof, cum, clamp(pr.s + f * half, 0, roofLen));
            dc = Math.min(dc, tongueGap(q.x, q.y));
          }
        const w = (1 - smoothstep(0.15 * k, 0.6 * k, dc)) * onRoof;
        const cap = (1 - smoothstep(0.45 * k, 0.6 * k, dc)) * onRoof;
        if (w <= 0 && cap <= 0) continue;
        const dp = Math.max(0, dc);
        const dm = g.d + (Math.min(g.d, dp) - g.d) * cap;
        g.d = dm + (dp - dm) * w;
      }
    }
    {
      const edgeX = Math.min(ulEdge.x, llEdge.x);
      const Rl = 0.6 * k;
      const apEff = lab > 0.5 ? Infinity : ap;
      for (const g of grid) {
        if (g.region !== 3 || g.mid.x < this.palate[this.palate.length - 1].x) continue;
        const dxl = Math.max(0, edgeX - g.mid.x);
        g.d = Math.min(g.d, Math.max(0, apEff + dxl * dxl / (2 * Rl)));
      }
    }
    const [aP, bP] = this.areaLaw.pharynx;
    const [aO, bO] = this.areaLaw.oral;
    const [aF, bF] = this.areaLaw.front;
    const teethX = this.palate[this.palate.length - 1].x;
    for (const g of grid) {
      if (g.region === 1) g.area = aP * Math.pow(g.d, bP);
      else if (g.region === 2) g.area = aO * Math.pow(g.d, bO);
      else {
        const u = clamp((g.mid.x - teethX) / (0.45 * k), 0, 1);
        const dental = aF * Math.pow(g.d, bF);
        const lip = Math.PI / 4 * g.d * lipW;
        g.area = lerp(dental, lip, u);
      }
    }
    for (let i = 1; i < grid.length - 1; i++) {
      const lim = 1.35 * Math.max(grid[i - 1].area, grid[i + 1].area);
      if (grid[i].area > lim) grid[i].area = lim;
    }
    if (a.lateral > 0) {
      for (const g of grid) {
        if (g.region >= 2 && dist(g.mid, T2) < 1.4 * k) g.area = Math.max(g.area, a.lateral * 0.35 * k * k);
      }
    }
    const epiLen = 2.4 * k * this.body.pharynx;
    let s = epiLen;
    for (let i = 0; i < grid.length; i++) {
      if (i > 0) s += dist(grid[i].mid, grid[i - 1].mid);
      grid[i].s = s;
    }
    const teethS = teethIdx < grid.length ? grid[teethIdx].s : grid[grid.length - 1].s;
    const lipS = grid[grid.length - 1].s;
    const pharynxLength = splitIndex > 0 ? grid[splitIndex].s : grid[nPh].s;
    const tongue = [...root, ...arcPts.slice(1), ...blade.slice(1), ...under.slice(1), ...floor.slice(1)];
    const upperLipOut = bezier3(ulEdge, add(ulEdge, v(0.25 * k, 0.35 * k)), P(8.3 + 0, 9.6), P(7.9, 10.4), 6);
    const lowerLipOut = bezier3(llEdge, add(llEdge, v(0.3 * k, -0.4 * k)), J(8.1, 6.3), J(7.6, 5.6), 6);
    const jawBone = [J(7.25, 6.75), J(7.4, 5.4), J(6.4, 4.6), J(3.5, 4.4), J(1.2, 5.2), J(-0.6, 7.4), J(-1.9, 9.6)];
    const nasal = catmullRom([this.pns, P(2.5, 10.8), P(5, 11.2), P(7.3, 10.6), P(8, 10.1)], 4);
    return {
      outer: outer.toArray(),
      inner: inner.toArray(),
      tongue,
      velum: [...velNasal, ...velOral.slice().reverse()],
      upperLip: [...upperLipIn, ...upperLipOut.slice(1)],
      lowerLip: [...lowerLipIn, ...lowerLipOut.slice(1)],
      upperTeeth: [P(6.15, 9.36), P(6.78, 8.7), P(7.12, 7.95), P(7.38, 8.7), P(7.4, 9.3)],
      lowerTeeth: lowerTeethPts,
      jawBone,
      epiglottis: [epiBase, epiTip, vallecula],
      nasalCavity: nasal,
      glottis,
      grid,
      length: lipS,
      pharynxLength,
      teethS,
      lipS,
      velumPort: Math.max(0, a.velum) * k * k,
      lipArea: grid[grid.length - 1].area,
      tongueCenter: B,
      tongueRadius: r,
      tip: T2,
      splitIndex
    };
  }
  /** Epilarynx area profile at s ∈ [0, epiLen]. */
  epilarynxArea(a, s, epiLen) {
    const u = s / epiLen;
    const vent = 0.95 * (1 - 0.75 * clamp(a.ventricular, 0, 1));
    const top = lerp(1.9, 0.35, clamp(a.epilarynx, 0, 1));
    const f = (x) => x < 0.3 ? 1.3 : x < 0.5 ? vent : lerp(1.2, top, (x - 0.5) / 0.5);
    const r = 0.03;
    let A = f(u);
    for (const u0 of [0.3, 0.5]) if (Math.abs(u - u0) < r) A = lerp(f(u0 - r), f(u0 + r), (u - (u0 - r)) / (2 * r));
    return A * this.k * this.k;
  }
  /**
   * Resample the tract into two uniform tubes (pharynx: glottis→velum, oral: velum→lips).
   * Uses the harmonic mean of area over each section (preserves constriction inertance and
   * exact closures).
   */
  resample(a, f, nPh, nOr, outPh, outOr, minPh, minOr) {
    const epiLen = 2.4 * this.k * this.body.pharynx;
    const g = f.grid;
    const flare = 0.1 * epiLen;
    const areaAt = (s) => {
      if (s <= epiLen - flare) return this.epilarynxArea(a, s, epiLen);
      if (s <= epiLen) return lerp(this.epilarynxArea(a, s, epiLen), g[0].area, (s - (epiLen - flare)) / flare);
      if (s <= g[0].s) return g[0].area;
      let lo = 0, hi = g.length - 1;
      if (s >= g[hi].s) return g[hi].area;
      while (hi - lo > 1) {
        const m = lo + hi >> 1;
        if (g[m].s <= s) lo = m;
        else hi = m;
      }
      const t = (s - g[lo].s) / Math.max(1e-9, g[hi].s - g[lo].s);
      return lerp(g[lo].area, g[hi].area, t);
    };
    const fill = (s0, s1, n, out, mins) => {
      const d = (s1 - s0) / n;
      const sub2 = 8;
      let gi = 0;
      for (let i = 0; i < n; i++) {
        let inv = 0;
        let closed = false;
        let mn = Infinity;
        for (let j = 0; j < sub2; j++) {
          const A = areaAt(s0 + d * (i + (j + 0.5) / sub2));
          if (A < mn) mn = A;
          if (A <= 1e-5) {
            closed = true;
            break;
          }
          inv += 1 / A;
        }
        const a0 = s0 + d * i, a1 = s0 + d * (i + 1) + (i === n - 1 ? 1e-6 : 0);
        while (gi < g.length && g[gi].s < a0) gi++;
        for (let q = gi; q < g.length && g[q].s <= a1; q++) {
          if (g[q].area < mn) mn = g[q].area;
          if (g[q].area <= 1e-5) closed = true;
        }
        out[i] = closed ? 0 : sub2 / inv;
        if (mins) mins[i] = closed ? 0 : Math.min(mn, out[i]);
      }
    };
    const sp = f.pharynxLength;
    fill(0, sp, nPh, outPh, minPh);
    fill(sp, f.lipS, nOr, outOr, minOr);
    return { phLen: sp, orLen: f.lipS - sp };
  }
};
function projectOn(pl, cum, px, py) {
  let best = Infinity, bs = 0, bx = 0, by = 0, sign = 1, bseg = 0;
  for (let i = 0; i < pl.xs.length - 1; i++) {
    const ax = pl.xs[i], ay = pl.ys[i];
    const ex = pl.xs[i + 1] - ax, ey = pl.ys[i + 1] - ay;
    const L2 = ex * ex + ey * ey;
    if (L2 < 1e-12) continue;
    let t = ((px - ax) * ex + (py - ay) * ey) / L2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + ex * t, qy = ay + ey * t;
    const d = Math.hypot(px - qx, py - qy);
    if (d < best) {
      best = d;
      bs = cum[i] + t * Math.sqrt(L2);
      bx = qx;
      by = qy;
      const cross = ex * (py - ay) - ey * (px - ax);
      sign = cross < 0 ? 1 : -1;
      bseg = i;
    }
  }
  return { s: bs, dist: best, signed: sign * best, x: bx, y: by, seg: bseg };
}
function pointAlong(pl, cum, s) {
  let i = 0;
  while (i < cum.length - 2 && cum[i + 1] < s) i++;
  const L = cum[i + 1] - cum[i];
  const u = L > 1e-9 ? clamp((s - cum[i]) / L, 0, 1) : 0;
  return { x: pl.xs[i] + (pl.xs[i + 1] - pl.xs[i]) * u, y: pl.ys[i] + (pl.ys[i + 1] - pl.ys[i]) * u };
}
function signedGap(pl, px, py) {
  let best = Infinity, inside = false;
  const xs = pl.xs, ys = pl.ys;
  for (let i = 0; i < xs.length - 1; i++) {
    const ax = xs[i], ay = ys[i], bx = xs[i + 1], by = ys[i + 1];
    const ex = bx - ax, ey = by - ay;
    const L2 = ex * ex + ey * ey;
    let t = L2 > 1e-12 ? ((px - ax) * ex + (py - ay) * ey) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = px - ax - ex * t, dy = py - ay - ey * t;
    const d2 = dx * dx + dy * dy;
    if (d2 < best) best = d2;
    if (ay > py !== by > py && px < ax + (py - ay) * ex / ey) inside = !inside;
  }
  const d = Math.sqrt(best);
  return inside ? -d : d;
}
function closestApproach(pl, cum, pts) {
  let d = Infinity, seg = 0;
  for (const p of pts) {
    const pr = projectOn(pl, cum, p.x, p.y);
    if (pr.signed < d) {
      d = pr.signed;
      seg = pr.seg;
    }
  }
  const ex = pl.xs[seg + 1] - pl.xs[seg], ey = pl.ys[seg + 1] - pl.ys[seg];
  const L = Math.hypot(ex, ey) || 1;
  return { d, n: { x: ey / L, y: -ex / L } };
}

// chimera-source/src/engine/voice/humanAirway.ts
var HumanAirway = class {
  net;
  tract;
  body;
  trachea;
  pharynx;
  oral;
  nasal;
  fossa;
  lungs;
  glottisPort;
  velumPort;
  radLips;
  radNose;
  nPh;
  nOr;
  phAreas;
  orAreas;
  phMin;
  orMin;
  frame = null;
  phLen = 8.8;
  orLen = 8.3;
  /** noise gains (tunable) */
  noiseGain = { glottis: 32e-7, constriction: 22e-7, teeth: 3e-6 };
  constructor(opts) {
    const body = this.body = opts.body ?? BODY_MALE;
    const k = body.scale;
    const fs = opts.fs;
    this.tract = new HumanVocalTract(body);
    const net = this.net = new AirwayNetwork(fs);
    const dxMin = C_SOUND / fs / 0.93;
    const phMin = 8.7 * k * (0.55 + 0.45 * body.pharynx) - 1.6 * k;
    const orMin = 8.3 * k - 1 * k;
    this.nPh = Math.max(8, Math.floor(phMin / dxMin));
    this.nOr = Math.max(8, Math.floor(orMin / dxMin));
    this.phAreas = new Float64Array(this.nPh);
    this.orAreas = new Float64Array(this.nOr);
    this.phMin = new Float64Array(this.nPh);
    this.orMin = new Float64Array(this.nOr);
    const trLen = 12 * k;
    this.trachea = net.addTube({ name: "trachea", n: Math.max(6, Math.floor(trLen / Math.max(dxMin, 0.9 * k))), length: trLen, area: 2.5 * k * k, wall: WALL_TRACHEA });
    this.pharynx = net.addTube({ name: "pharynx", n: this.nPh, length: 8.8 * k, area: 3 * k * k, wall: WALL_SOFT, wallRadiation: 0.25, perimeterFactor: 1.25 });
    this.oral = net.addTube({ name: "oral", n: this.nOr, length: 8.3 * k, area: 3 * k * k, wall: WALL_SOFT, wallRadiation: 0.25, perimeterFactor: 1.5 });
    const naLen = 11.4 * k;
    const nNa = Math.max(8, Math.floor(naLen / Math.max(dxMin, 0.5 * k)));
    const naAreas = Array.from({ length: nNa }, (_, i) => {
      const u = (i + 0.5) / nNa;
      const a = u < 0.18 ? 2.6 : u < 0.75 ? 2 - 0.6 * (u - 0.18) : u < 0.9 ? 1.4 : 1;
      return a * k * k;
    });
    this.nasal = net.addTube({ name: "nasal", n: nNa, length: naLen, area: naAreas, wall: WALL_NASAL, perimeterFactor: 3.2, viscousFactor: 2.5 });
    this.fossa = net.addTube({ name: "piriform", n: 3, length: 2 * k, area: 0.9 * k * k, wall: WALL_SOFT, perimeterFactor: 1.3 });
    this.lungs = net.addPressureNode("lungs");
    const trA = 2.5 * k * k;
    net.addPort(this.lungs, this.trachea.firstNode, { area: trA, length: 1, kEntrance: 0, kExit: 0, extraResistance: 0.5 * RHO * C_SOUND / trA });
    this.glottisPort = net.addPort(this.trachea.lastNode, this.pharynx.firstNode, { area: 0, length: 0.3 * k, kEntrance: 0.37, kExit: 1, slitWidth: 1.4 * k });
    net.connect(this.pharynx.lastNode, this.oral.firstNode);
    this.velumPort = net.addPort(this.pharynx.lastNode, this.nasal.firstNode, { area: 0, length: 1 * k, kEntrance: 0.3, kExit: 0.8 });
    const fossaNode = this.pharynx.node(Math.min(this.nPh - 1, Math.round(2.6 / 8.8 * this.nPh)));
    net.connect(fossaNode, this.fossa.firstNode);
    const sinus = net.addCavity("sinus", 14 * k * k * k, null);
    net.addPort(this.nasal.node(Math.round(nNa * 0.45)), sinus, { area: 0.12 * k * k, length: 0.5 * k, kEntrance: 0, kExit: 0, includeHalfSections: false });
    this.radLips = net.addRadiation(this.oral.lastNode);
    this.radNose = net.addRadiation(this.nasal.lastNode);
    net.finalize();
  }
  /** Internal branch index helpers */
  branchOf(t, i) {
    return t.branch(Math.max(0, Math.min(t.n - 2, i)));
  }
  /** max area change rate (cm²/s, body-scaled): a physiological guard against geometric jumps */
  maxAreaRate = 45;
  /** additional rate per cm² of current area (1/s) */
  areaRateGain = 40;
  /**
   * The last part of a closure is slower than a release: contact spreads over the palate as
   * tissue compresses, while a release is ballistic. Sealing at the opening rate drove the air
   * the articulator displaces through a slit that shut within ~1 ms (an audible click). Below
   * sealHi cm² the closing rate eases from maxAreaRate down to sealRate, and below sealEase it
   * slows further (∝ √A) so the seal itself is reached smoothly.
   */
  sealRate = 5;
  sealLo = 0.03;
  sealHi = 0.4;
  /** below this area (cm²) the closing rate slows with √A, so the seal is reached smoothly */
  sealEase = 0.03;
  /** areas committed at the start of the current control step (slew-limit baseline) */
  basePh = null;
  baseOr = null;
  basePhMin = null;
  baseOrMin = null;
  baseDt = 0;
  /** Geometry → targets for the next block. Returns the computed frame. `dt` enables slew limiting. */
  apply(a, dt = 0) {
    if (dt > 0) {
      if (!this.basePh) {
        this.basePh = new Float64Array(this.nPh);
        this.baseOr = new Float64Array(this.nOr);
        this.basePhMin = new Float64Array(this.nPh);
        this.baseOrMin = new Float64Array(this.nOr);
      }
      this.basePh.set(this.phAreas);
      this.baseOr.set(this.orAreas);
      this.basePhMin.set(this.phMin);
      this.baseOrMin.set(this.orMin);
    }
    this.baseDt = dt;
    return this.commit(a, dt);
  }
  /**
   * Recompute the geometry within the same control step (after a contact correction moved an
   * articulator), still slew-limited against the areas the step started from: re-applying
   * without the limit let closures appear within one block, a pressure and output spike.
   */
  reapply(a) {
    return this.commit(a, this.baseDt);
  }
  commit(a, dt) {
    const f = this.frame = this.tract.compute(a);
    const { phLen, orLen } = this.tract.resample(a, f, this.nPh, this.nOr, this.phAreas, this.orAreas, this.phMin, this.orMin);
    const oldPh = this.basePh, oldOr = this.baseOr, oldPhMin = this.basePhMin, oldOrMin = this.baseOrMin;
    if (dt > 0 && oldPh && oldOr && oldPhMin && oldOrMin) {
      const k2 = this.body.scale * this.body.scale;
      const clampArr = (cur, old, mins, oldMins) => {
        const openR = this.maxAreaRate * k2, gain = this.areaRateGain;
        const sealR = this.sealRate * k2, lo = this.sealLo * k2, hi = this.sealHi * k2, ease = this.sealEase * k2;
        const closeR = (A) => {
          if (A < ease) return sealR * Math.sqrt(Math.max(0, A) / ease);
          const u = A <= lo ? 0 : A >= hi ? 1 : (A - lo) / (hi - lo);
          return sealR + (openR - sealR) * u * u * (3 - 2 * u);
        };
        for (let i = 0; i < cur.length; i++) {
          const d = cur[i] - old[i];
          if (d > 0) {
            const lim = (openR + gain * cur[i]) * dt;
            if (d > lim) cur[i] = old[i] + lim;
          } else {
            const lim = (closeR(old[i]) + gain * old[i]) * dt;
            if (d < -lim) cur[i] = old[i] - lim;
          }
          const dm = mins[i] - oldMins[i];
          if (dm > 0) {
            const limM = (openR + gain * mins[i]) * dt;
            if (dm > limM) mins[i] = oldMins[i] + limM;
          } else {
            const limM = (closeR(oldMins[i]) + gain * oldMins[i]) * dt;
            if (dm < -limM) mins[i] = oldMins[i] - limM;
          }
          if (mins[i] > cur[i]) mins[i] = cur[i];
          if (mins[i] < 0) mins[i] = 0;
        }
      };
      clampArr(this.phAreas, oldPh, this.phMin, oldPhMin);
      clampArr(this.orAreas, oldOr, this.orMin, oldOrMin);
    }
    this.phLen = phLen;
    this.orLen = orLen;
    this.net.setTubeTargets(this.pharynx, this.phAreas, phLen, this.phMin);
    this.net.setTubeTargets(this.oral, this.orAreas, orLen, this.orMin);
    this.net.setPortTarget(this.velumPort, f.velumPort);
    this.updateNoise(f);
    return f;
  }
  /** Register turbulence sources: glottis, narrowest supraglottal constriction, teeth obstacle. */
  updateNoise(f) {
    const g = this.noiseGain;
    const list = [];
    list.push({ src: this.glottisPort, fwd: this.branchOf(this.pharynx, 1), bwd: this.branchOf(this.trachea, this.trachea.n - 2), gain: g.glottis, lowpassHz: 3500, highpassHz: 300 });
    const nPh = this.nPh, nOr = this.nOr;
    let minA = Infinity, minI = -1;
    for (let i = 0; i < nPh + nOr; i++) {
      const A = i < nPh ? this.phMin[i] : this.orMin[i - nPh];
      if (A > 0 && A < minA) {
        minA = A;
        minI = i;
      }
    }
    const k2 = this.body.scale * this.body.scale;
    const wArea = minI >= 0 ? 1 - smoothstep(0.35 * k2, 0.9 * k2, minA) : 0;
    if (wArea > 0) {
      const dxPh = this.phLen / nPh, dxOr = this.orLen / nOr;
      const toBranch = (gi) => gi < nPh ? this.branchOf(this.pharynx, gi) : gi === nPh ? -1 : this.branchOf(this.oral, gi - nPh);
      const dx = minI < nPh ? dxPh : dxOr;
      const off = Math.max(1, Math.round(0.9 * this.body.scale / dx));
      const src = toBranch(Math.min(minI, nPh + nOr - 2));
      const fwd = toBranch(Math.min(nPh + nOr - 2, minI + off));
      const bwd = toBranch(Math.max(0, minI - off));
      if (src >= 0 && fwd >= 0 && bwd >= 0) {
        list.push({ src, fwd, bwd, gain: g.constriction * wArea, lowpassHz: 2600, highpassHz: 350 });
        const sMin = minI < nPh ? (minI + 0.5) * dxPh : this.phLen + (minI - nPh + 0.5) * dxOr;
        const behind = (f.teethS - sMin) / this.body.scale;
        const wDist = smoothstep(0.15, 0.5, behind) * (1 - smoothstep(2.6, 4, behind));
        const wJet = 1 - smoothstep(0.2 * k2, 0.5 * k2, minA);
        const wt = wDist * wJet;
        if (wt > 1e-3) {
          const teethI = nPh + Math.min(nOr - 2, Math.max(0, Math.round((f.teethS - this.phLen) / dxOr)));
          const tb = toBranch(teethI);
          if (tb >= 0) list.push({ src, fwd: tb, bwd, gain: g.teeth * wt, lowpassHz: 5e3, highpassHz: 1200 });
        }
      }
    }
    this.net.setNoiseSources(list);
  }
};

// chimera-source/src/engine/sources/glottis.ts
var DEFAULT_GLOTTIS = {
  f0: 110,
  amplitude: 0.16,
  abduction: 0,
  chink: 6e-3,
  openQuotient: 0.62,
  skew: 0.62,
  closureSharpness: 0.6,
  effort: 0.7,
  jitter: 4e-3,
  shimmer: 0.03,
  vibratoDepth: 0,
  vibratoRate: 5.5,
  drift: 6,
  fry: 0,
  diplophonia: 0,
  closure: 0,
  chaos: 0
};
var ParametricGlottis = class {
  fs;
  params = { ...DEFAULT_GLOTTIS };
  phase = 0;
  cycleAmp = 1;
  cyclePeriodScale = 1;
  cycleIndex = 0;
  chaosX = 0.37;
  vibPhase = 0;
  rng = new Rng(777);
  drift;
  driftValue = 0;
  driftCounter = 0;
  pitchFactor = 1;
  /** smoothed voicing gate 0..1 (telemetry) */
  voicing = 0;
  voicingSm = 0;
  /** smoothed transglottal pressure (dyn/cm²) */
  dpSm = 0;
  dpCoef;
  voiceCoef;
  /** last area (telemetry) */
  area = 0;
  /** instantaneous f0 actually used (telemetry) */
  f0Now = 110;
  /** phonation threshold pressure (dyn/cm²) */
  threshold = 2.5 * CM_H2O;
  // per-sample smoothing of control-rate parameters (steps in the glottal area at high airflow
  // radiate as clicks, because the output is the derivative of flow)
  staticSm = 0;
  closureSm = 0;
  ampSm = 0;
  smCoef;
  constructor(fs) {
    this.fs = fs;
    this.drift = new Drift(fs / 32, 0.3, 4242);
    this.dpCoef = 1 - Math.exp(-TAU * 30 / fs);
    this.voiceCoef = 1 - Math.exp(-TAU * 25 / fs);
    this.smCoef = 1 - Math.exp(-1 / (4e-3 * fs));
  }
  /** Reset phase etc. */
  reset() {
    this.phase = 0;
    this.voicingSm = 0;
    this.dpSm = 0;
  }
  /**
   * Advance one sample. `dp` is the instantaneous transglottal pressure (p_sub − p_supra).
   * Returns the glottal area (cm²).
   */
  next(dp) {
    const P = this.params;
    this.dpSm += this.dpCoef * (dp - this.dpSm);
    if (--this.driftCounter <= 0) {
      this.driftCounter = 32;
      this.driftValue = this.drift.step();
      this.vibPhase += P.vibratoRate * 32 / this.fs * (1 + 0.04 * this.driftValue);
      if (this.vibPhase > 1) this.vibPhase -= 1;
      const cents = P.vibratoDepth * Math.sin(TAU * this.vibPhase) + P.drift * this.driftValue;
      this.pitchFactor = Math.pow(2, cents / 1200);
    }
    let f0 = P.f0 * this.pitchFactor;
    if (P.fry > 0) f0 = f0 * (1 - P.fry) + Math.min(f0, 48) * P.fry;
    this.f0Now = f0;
    const pressureGate = smoothstep(this.threshold * 0.8, this.threshold * 1.6, this.dpSm);
    const adductGate = 1 - smoothstep(0.08, 0.22, this.staticSm - P.chink);
    const target = pressureGate * adductGate * (1 - this.closureSm);
    this.voicingSm += this.voiceCoef * (target - this.voicingSm);
    this.voicing = this.voicingSm;
    this.phase += f0 / this.fs / this.cyclePeriodScale;
    if (this.phase >= 1) {
      this.phase -= 1;
      this.cycleIndex++;
      const alt = this.cycleIndex & 1 ? 1 : -1;
      let chaosP = 0, chaosA = 0;
      if (P.chaos > 0) {
        const r = 2.9 + 1.1 * Math.min(1, P.chaos);
        this.chaosX = r * this.chaosX * (1 - this.chaosX);
        if (!(this.chaosX > 0 && this.chaosX < 1)) this.chaosX = 0.37;
        const dev = this.chaosX - 0.5;
        chaosP = 0.45 * P.chaos * dev;
        chaosA = 1.1 * P.chaos * dev;
      }
      this.cyclePeriodScale = 1 + P.jitter * this.rng.gauss() + P.diplophonia * 0.08 * alt + chaosP;
      this.cyclePeriodScale = clamp(this.cyclePeriodScale, 0.55, 1.8);
      this.cycleAmp = Math.max(0.12, 1 + P.shimmer * this.rng.gauss() - P.diplophonia * 0.35 * (alt > 0 ? 1 : 0) + chaosA);
    }
    let oq = clamp(P.openQuotient - 0.18 * (P.effort - 0.5), 0.25, 0.98);
    if (P.fry > 0) oq = oq * (1 - P.fry) + 0.28 * P.fry;
    let pulse = this.shape(this.phase, oq, P.skew, P.closureSharpness);
    if (P.fry > 0.3) {
      const ph2 = this.phase - 0.38;
      if (ph2 > 0) pulse += 0.55 * smoothstep(0.3, 0.8, P.fry) * this.shape(ph2, oq * 0.8, P.skew, P.closureSharpness);
    }
    const effortScale = 0.45 + 0.75 * P.effort;
    const sc = this.smCoef;
    this.ampSm += sc * (P.amplitude * effortScale - this.ampSm);
    this.closureSm += sc * (P.closure - this.closureSm);
    this.staticSm += sc * (P.abduction + P.chink - this.staticSm);
    const vib = this.ampSm * this.cycleAmp * this.voicingSm * pulse;
    const statics = this.staticSm * (1 - 0.92 * this.closureSm);
    const a = Math.max(0, vib + statics);
    this.area = a;
    return a;
  }
  /** Normalised area pulse (0..1) at cycle phase ph. */
  shape(ph, oq, skew, sharp) {
    if (ph >= oq) return 0;
    const t = ph / oq;
    const s = clamp(skew, 0.3, 0.9);
    if (t < s) return 0.5 - 0.5 * Math.cos(Math.PI * t / s);
    const u = (t - s) / (1 - s);
    const soft = 0.5 + 0.5 * Math.cos(Math.PI * u);
    const hard = Math.cos(0.5 * Math.PI * u);
    return soft + (hard - soft) * sharp;
  }
  get cyclePhase() {
    return this.phase;
  }
};

// chimera-source/src/engine/control/articulators.ts
var ARTIC_KEYS = ["jaw", "tbX", "tbY", "ttX", "ttY", "ttCurl", "root", "lipAp", "lipProt", "lipWidth", "labiodental", "velum", "larynx", "epilarynx", "ventricular", "lateral", "dorsum"];
var BOUNDED = /* @__PURE__ */ new Set(["velum"]);
var ARTIC_SPECS = {
  // vowel articulators fast enough to reach their targets in Klatt-length vowels (VocalTractLab's
  // fitted time constants are mostly 5–40 ms; second-order ω = 2π·hz here)
  jaw: { min: -0.1, max: 2.6, hz: 10 },
  tbX: { min: 1, max: 4.8, hz: 12 },
  tbY: { min: 4.8, max: 9.2, hz: 12 },
  ttX: { min: 3.5, max: 8, hz: 13 },
  ttY: { min: 5, max: 10.8, hz: 13 },
  ttCurl: { min: 0, max: 1, hz: 9 },
  root: { min: -1, max: 1, hz: 9 },
  lipAp: { min: -0.4, max: 2.4, hz: 11 },
  lipProt: { min: -0.2, max: 1.5, hz: 11 },
  lipWidth: { min: 0, max: 1, hz: 11 },
  labiodental: { min: 0, max: 1, hz: 10 },
  // the velum moves fast (it must seal within a few tens of ms after a nasal) and rests a
  // little past closed, so a closure seals in finite time instead of creeping to zero
  velum: { min: -0.25, max: 1.4, hz: 12 },
  larynx: { min: -1.6, max: 1.6, hz: 8 },
  epilarynx: { min: 0, max: 1, hz: 6 },
  ventricular: { min: 0, max: 1, hz: 6 },
  lateral: { min: 0, max: 1, hz: 10 },
  dorsum: { min: 0, max: 1, hz: 9 }
};
var ArticulatorBank = class {
  x = { ...NEUTRAL };
  v;
  target = { ...NEUTRAL };
  /** when true the tongue tip rests behind the lower incisors (follows jaw & tongue body) */
  tipFree = true;
  /** per-articulator speed multiplier (gestures can request faster/slower motion) */
  speed;
  omega;
  constructor() {
    this.v = Object.fromEntries(ARTIC_KEYS.map((k) => [k, 0]));
    this.speed = Object.fromEntries(ARTIC_KEYS.map((k) => [k, 1]));
    this.omega = Object.fromEntries(ARTIC_KEYS.map((k) => [k, 2 * Math.PI * ARTIC_SPECS[k].hz]));
    const tip = restTip(NEUTRAL.jaw, NEUTRAL.tbX, NEUTRAL.tbY);
    this.x.ttX = this.target.ttX = tip.x;
    this.x.ttY = this.target.ttY = tip.y;
  }
  setTarget(values) {
    for (const k of Object.keys(values)) {
      const val = values[k];
      if (val === void 0 || !Number.isFinite(val)) continue;
      const s = ARTIC_SPECS[k];
      if (!s) continue;
      this.target[k] = Math.min(s.max, Math.max(s.min, val));
    }
  }
  /** Jump immediately (no dynamics), e.g. on voice creation. */
  snap(values) {
    this.setTarget(values);
    for (const k of ARTIC_KEYS) {
      this.x[k] = this.target[k];
      this.v[k] = 0;
    }
  }
  /** effective targets used in the last step (base blended with gestures), for telemetry */
  effective = { ...NEUTRAL };
  /**
   * Advance the dynamics. `blend(k)` may return a gesture blend for key k: weighted mean value,
   * total weight and a speed multiplier. The performer's base target joins with weight `baseWeight`.
   */
  step(dt, blend, baseWeight = 1) {
    let restX = 0, restY = 0;
    if (this.tipFree) {
      const tip = restTip(this.x.jaw, this.x.tbX, this.x.tbY);
      restX = tip.x;
      restY = tip.y;
      this.target.ttX = tip.x;
      this.target.ttY = tip.y;
    }
    for (const k of ARTIC_KEYS) {
      let tgt = this.target[k];
      let sp = this.speed[k];
      if (blend) {
        const b = blend(k);
        if (b && b.weight > 0) {
          if (BOUNDED.has(k)) {
            tgt += Math.min(1, b.weight / 2) * (b.value - tgt);
          } else {
            const bw = baseWeight;
            tgt = (tgt * bw + b.value * b.weight) / (bw + b.weight);
          }
          sp *= b.speed;
        }
      }
      const s = ARTIC_SPECS[k];
      if (tgt < s.min) tgt = s.min;
      else if (tgt > s.max) tgt = s.max;
      this.effective[k] = tgt;
      const w = this.omega[k] * sp;
      const acc = w * w * (tgt - this.x[k]) - 2 * w * this.v[k];
      this.v[k] += acc * dt;
      this.x[k] += this.v[k] * dt;
    }
    void restX;
    void restY;
  }
};

// chimera-source/src/engine/airway/decimator.ts
function besselI0(x) {
  let sum = 1, term = 1;
  for (let k = 1; k < 30; k++) {
    term *= x / (2 * k) * (x / (2 * k));
    sum += term;
    if (term < 1e-12 * sum) break;
  }
  return sum;
}
function designLowpass(taps, cutoff, beta = 8) {
  const h = new Float64Array(taps);
  const mid = (taps - 1) / 2;
  const i0b = besselI0(beta);
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const x = i - mid;
    const sinc = x === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * x) / (Math.PI * x);
    const r = 2 * i / (taps - 1) - 1;
    const w = besselI0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0b;
    h[i] = sinc * w;
    sum += h[i];
  }
  for (let i = 0; i < taps; i++) h[i] /= sum;
  return h;
}
var Decimator = class {
  factor;
  h;
  buf;
  pos = 0;
  count = 0;
  value = 0;
  constructor(factor, tapsPerPhase = 24) {
    this.factor = factor;
    const taps = factor === 1 ? 1 : factor * tapsPerPhase + 1;
    this.h = factor === 1 ? Float64Array.of(1) : designLowpass(taps, 0.46 / factor, 8.5);
    this.buf = new Float64Array(taps * 2);
  }
  /** Push one input sample; returns true when an output sample is ready in `value`. */
  push(x) {
    const n = this.h.length;
    this.buf[this.pos] = x;
    this.buf[this.pos + n] = x;
    this.pos = this.pos + 1 === n ? 0 : this.pos + 1;
    if (++this.count < this.factor) return false;
    this.count = 0;
    let acc = 0;
    const h = this.h;
    const b = this.buf;
    const start = this.pos;
    for (let i = 0; i < n; i++) acc += h[n - 1 - i] * b[start + i];
    this.value = acc;
    return true;
  }
};

// chimera-source/src/engine/control/score.ts
function activation(g, t) {
  if (t <= g.t0 - g.rampIn || t >= g.t1 + g.rampOut) return 0;
  if (t < g.t0) {
    const u = (t - (g.t0 - g.rampIn)) / Math.max(1e-6, g.rampIn);
    return 0.5 - 0.5 * Math.cos(Math.PI * u);
  }
  if (t > g.t1) {
    const u = (t - g.t1) / Math.max(1e-6, g.rampOut);
    return 0.5 + 0.5 * Math.cos(Math.PI * u);
  }
  return 1;
}
var GestureScore = class {
  gestures = [];
  /** end time of the latest gesture (s) */
  end = 0;
  add(g) {
    this.gestures.push(g);
    this.end = Math.max(this.end, g.t1 + g.rampOut + (g.releaseHold ?? 0));
  }
  addAll(gs) {
    for (const g of gs) this.add(g);
  }
  clear() {
    this.gestures.length = 0;
    this.end = 0;
  }
  /**
   * End every gesture with this tag at time t. One not yet begun is dropped; one still ramping
   * in turns round and ramps out from its present activation (no later rise); one at full
   * strength starts its ramp-out now. Those already ending are left alone.
   */
  release(tag, t) {
    this.gestures = this.gestures.filter((g) => g.tag !== tag || t > g.t0 - g.rampIn);
    for (const g of this.gestures) {
      if (g.tag !== tag || g.t1 <= t) continue;
      if (t < g.t0) {
        const a = activation(g, t);
        const u = Math.acos(Math.min(1, Math.max(-1, 2 * a - 1))) / Math.PI;
        g.t1 = t - u * Math.max(1e-6, g.rampOut);
        g.t0 = g.t1;
      } else g.t1 = t;
    }
    let end = 0;
    for (const g of this.gestures) end = Math.max(end, g.t1 + g.rampOut + (g.releaseHold ?? 0));
    this.end = end;
  }
  /** Drop gestures that have fully finished before time t. */
  prune(t) {
    if (this.gestures.length === 0) return;
    this.gestures = this.gestures.filter((g) => g.t1 + g.rampOut + (g.releaseHold ?? 0) > t);
  }
  get size() {
    return this.gestures.length;
  }
  /** Active gestures at time t (for visualisation). */
  activeAt(t) {
    return this.gestures.filter((g) => activation(g, t) > 0);
  }
  /** Blend for one key at time t. */
  blend(key, t, out) {
    let wsum = 0, vsum = 0, speed = 1;
    for (let i = 0; i < this.gestures.length; i++) {
      const g = this.gestures[i];
      const target = g.targets[key];
      if (target === void 0) continue;
      const act = activation(g, t);
      if (g.speed && g.speed > speed && t >= g.t0 - g.rampIn && t <= g.t1 + g.rampOut + (g.releaseHold ?? 0)) speed = g.speed;
      if (act <= 0) continue;
      const w = act * g.strength;
      wsum += w;
      vsum += w * target;
    }
    out.value = wsum > 0 ? vsum / wsum : 0;
    out.weight = wsum;
    out.speed = speed;
    return out;
  }
};

// chimera-source/src/engine/voice/humanVoice.ts
var DEFAULT_SOURCE = {
  f0: 110,
  glide: 0.06,
  pressure: 8,
  breathiness: 0.15,
  tension: 0.5,
  fry: 0,
  roughness: 0.1,
  vibratoDepth: 0,
  vibratoRate: 5.5,
  drift: 5,
  voiced: true
};
var SCOPE_LEN = 4096;
var SCOPE_POINTS = 256;
var HumanVoice = class {
  fsOut;
  M;
  fs;
  airway;
  glottis;
  artic = new ArticulatorBank();
  source = { ...DEFAULT_SOURCE };
  dec;
  ctrlEvery;
  // internal samples per control step
  ctrlCounter = 0;
  /** breath gate 0..1 (note on/off) */
  gate = 0;
  gateTarget = 0;
  /** time left (s) during which a release of the gate follows the score's own breath ramp */
  scoreBreathHold = 0;
  pLung = 0;
  f0 = DEFAULT_SOURCE.f0;
  outputGain = 55e-8;
  dcX = 0;
  dcY = 0;
  dcCoef;
  // telemetry accumulators
  rmsAcc;
  rmsCount = 0;
  flowSm;
  scopeArea = new Float32Array(SCOPE_LEN);
  scopeFlow = new Float32Array(SCOPE_LEN);
  scopePos = 0;
  cycleStarts = new Int32Array(8);
  cycleIdx = 0;
  lastPhase = 0;
  outAcc = 0;
  outCount = 0;
  sub = 0;
  /** gestural score and voice clock (s) */
  score = new GestureScore();
  clock = 0;
  tmpBlend = { value: 0, weight: 0, speed: 1 };
  baseAbduction = 0;
  baseClosure = 0;
  scoreF0 = null;
  constructor(opts) {
    this.fsOut = opts.fsOut;
    this.M = opts.oversample ?? 2;
    this.fs = this.fsOut * this.M;
    this.airway = new HumanAirway({ fs: this.fs, body: opts.body ?? BODY_MALE });
    this.glottis = new ParametricGlottis(this.fs);
    this.dec = new Decimator(this.M);
    this.ctrlEvery = 64 * this.M;
    this.dcCoef = Math.exp(-2 * Math.PI * 25 / this.fsOut);
    this.limHoldN = Math.round(0.025 * this.fsOut);
    this.limRelease = Math.exp(-1 / (0.2 * this.fsOut));
    const nTract = this.airway.nPh + this.airway.nOr;
    this.rmsAcc = new Float64Array(nTract);
    this.flowSm = new Float64Array(nTract);
    this.airway.apply(this.artic.x);
    this.airway.net.snapToTargets();
    this.outputGain *= this.airway.body.scale < 0.95 ? 0.55 : 1;
    this.applySource();
  }
  setArticulation(values, tipFree) {
    if (tipFree !== void 0) this.artic.tipFree = tipFree;
    this.artic.setTarget(values);
  }
  setSource(values) {
    Object.assign(this.source, values);
    this.applySource();
  }
  /** Add gestures (times on the voice clock). */
  schedule(gestures) {
    this.score.addAll(gestures);
  }
  /** End the open-ended gestures with this tag now (a sung note's key was released). */
  release(tag) {
    this.score.release(tag, this.clock);
  }
  /** Cancel scheduled gestures (speech stops; the voice returns to the performer's posture). */
  cancelScore() {
    this.score.clear();
  }
  /** breath/voice on (1) or off (0); intermediate values scale the pressure */
  setGate(level) {
    this.gateTarget = clamp(level, 0, 1.5);
  }
  applySource() {
    const s = this.source;
    const g = this.glottis.params;
    const k2 = this.airway.body.scale * this.airway.body.scale;
    g.amplitude = 0.17 * k2 * (s.voiced ? 1 : 0);
    g.abduction = (s.voiced ? 0.1 * s.breathiness * s.breathiness : 0.2 + 0.1 * s.breathiness) * k2;
    this.baseAbduction = g.abduction;
    this.baseClosure = 0;
    g.chink = (4e-3 + 0.03 * s.breathiness) * k2;
    g.openQuotient = 0.78 - 0.36 * s.tension;
    g.closureSharpness = 0.25 + 0.7 * s.tension;
    g.skew = 0.56 + 0.16 * s.tension;
    g.fry = s.fry;
    g.jitter = 3e-3 + 0.035 * s.roughness;
    g.shimmer = 0.02 + 0.22 * s.roughness;
    g.diplophonia = s.roughness > 0.5 ? (s.roughness - 0.5) * 1.4 : 0;
    g.vibratoDepth = s.vibratoDepth;
    g.vibratoRate = s.vibratoRate;
    g.drift = s.drift;
    g.effort = clamp((Math.abs(s.pressure) - 3) / 10, 0, 1);
  }
  limEnv = 0;
  limHold = 0;
  limHoldN;
  limRelease;
  /** Render n output samples into out[offset..]. */
  render(out, offset, n) {
    const air = this.airway;
    const net = air.net;
    const M = this.M;
    const lungs = air.lungs;
    const sub2 = air.trachea.lastNode;
    const supra = air.pharynx.firstNode;
    const gp = air.glottisPort;
    const glot = this.glottis;
    const nPh = air.nPh;
    const nOr = air.nOr;
    const phFirst = air.pharynx.firstNode;
    const orFirst = air.oral.firstNode;
    const p = net.p;
    for (let i = 0; i < n; i++) {
      for (let m = 0; m < M; m++) {
        if (this.ctrlCounter <= 0) this.control();
        this.ctrlCounter--;
        net.setFixedPressure(lungs, this.pLung);
        const a = glot.next(p[sub2] - p[supra]);
        net.setPortArea(gp, a);
        const y = net.step();
        if (this.dec.push(y)) {
          let v2 = this.dec.value * this.outputGain;
          const hp = v2 - this.dcX + this.dcCoef * this.dcY;
          this.dcX = v2;
          this.dcY = hp;
          v2 = hp;
          const av = Math.abs(v2);
          if (av >= this.limEnv) {
            this.limEnv = av;
            this.limHold = this.limHoldN;
          } else if (this.limHold > 0) this.limHold--;
          else this.limEnv *= this.limRelease;
          if (this.limEnv > 0.75) v2 *= 0.75 / this.limEnv;
          const al = Math.abs(v2);
          if (al > 0.85) v2 = Math.sign(v2) * (0.85 + 0.15 * Math.tanh((al - 0.85) / 0.15));
          out[offset + i] = v2;
          this.outAcc += v2 * v2;
          this.outCount++;
          this.scopeArea[this.scopePos] = a;
          this.scopeFlow[this.scopePos] = net.U[gp];
          const ph = glot.cyclePhase;
          if (ph < this.lastPhase) {
            this.cycleStarts[this.cycleIdx & 7] = this.scopePos;
            this.cycleIdx++;
          }
          this.lastPhase = ph;
          this.scopePos = (this.scopePos + 1) % SCOPE_LEN;
        }
        if ((++this.sub & 3) === 0) {
          for (let k = 0; k < nPh; k++) {
            const v2 = p[phFirst + k];
            this.rmsAcc[k] += v2 * v2;
          }
          for (let k = 0; k < nOr; k++) {
            const v2 = p[orFirst + k];
            this.rmsAcc[nPh + k] += v2 * v2;
          }
          this.rmsCount++;
        }
      }
    }
  }
  /** Control-rate update: articulator dynamics, geometry → areas, breath, pitch. */
  control() {
    const dt = this.ctrlEvery / this.fs;
    const t = this.clock;
    const score = this.score;
    const tmp = this.tmpBlend;
    let breathAct = 0, breathVal = 0;
    let f0Target = this.source.f0;
    const gp = this.glottis.params;
    if (score.size > 0) {
      this.artic.step(dt, (k) => score.blend(k, t, tmp), 0.05);
      const k2 = this.airway.body.scale * this.airway.body.scale;
      const ab = score.blend("abduction", t, tmp);
      const abAct = ab.weight > 0 ? Math.min(1, ab.weight / 2) : 0;
      gp.abduction = this.baseAbduction + ab.value * abAct * k2;
      const cl = score.blend("closure", t, tmp);
      gp.closure = Math.max(this.baseClosure, cl.weight > 0 ? cl.value * Math.min(1, cl.weight / 2) : 0);
      const br = score.blend("breath", t, tmp);
      if (br.weight > 0) {
        breathAct = Math.min(1, br.weight);
        breathVal = br.value;
      }
      const vb = score.blend("vibrato", t, tmp);
      gp.vibratoDepth = vb.weight > 0 ? (this.source.vibratoDepth * 0.05 + vb.value * vb.weight) / (0.05 + vb.weight) : this.source.vibratoDepth;
      const pf = score.blend("f0", t, tmp);
      if (pf.weight > 0) {
        f0Target = (this.source.f0 * 0.02 + pf.value * pf.weight) / (0.02 + pf.weight);
        this.scoreF0 = f0Target;
      } else this.scoreF0 = null;
      if ((this.clock * 10 | 0) !== ((this.clock - dt) * 10 | 0)) score.prune(t - 0.2);
    } else {
      this.artic.step(dt);
      gp.abduction = this.baseAbduction;
      gp.closure = this.baseClosure;
      this.scoreF0 = null;
    }
    this.clock += dt;
    this.airway.apply(this.artic.x, dt);
    if (this.enforceContacts()) this.airway.reapply(this.artic.x);
    this.airway.net.beginBlock(this.ctrlEvery);
    this.ctrlCounter = this.ctrlEvery;
    const scoreBreath = breathVal * breathAct;
    const gateGoal = scoreBreath < 0 ? scoreBreath : Math.max(this.gateTarget, scoreBreath);
    this.scoreBreathHold = breathAct > 0 ? 0.15 : Math.max(0, this.scoreBreathHold - dt);
    const tau = gateGoal > this.gate ? 0.025 : this.scoreBreathHold > 0 ? 0.02 : 0.07;
    this.gate += (gateGoal - this.gate) * (1 - Math.exp(-dt / tau));
    this.pLung = this.source.pressure * CM_H2O * this.gate;
    this.glottis.params.effort = clamp((Math.abs(this.source.pressure * this.gate) - 3) / 10, 0, 1);
    const g = Math.max(2e-3, this.scoreF0 !== null ? 0.03 : this.source.glide);
    this.f0 *= Math.pow(f0Target / this.f0, 1 - Math.exp(-dt / g));
    this.glottis.params.f0 = this.f0;
    const U = this.airway.net.U;
    const a = 1 - Math.exp(-dt / 0.03);
    const nPh = this.airway.nPh;
    for (let k = 0; k < nPh + this.airway.nOr; k++) {
      const br = k < nPh ? this.airway.branchOf(this.airway.pharynx, k) : this.airway.branchOf(this.airway.oral, k - nPh);
      this.flowSm[k] += a * (U[br] - this.flowSm[k]);
    }
  }
  /** tissue may compress this far (cm) before the palate stops the articulator */
  maxPenetration = 0.1;
  /**
   * Contact constraint: articulators cannot travel into the palate. Beyond `maxPenetration` of
   * tissue compression, the tongue tip/body is projected back along the contact normal and its
   * inward velocity removed (inelastic). Keeps held closures still (no air pumping), makes
   * releases start at the surface, and keeps the drawn anatomy physical.
   */
  enforceContacts() {
    const tract = this.airway.tract;
    const x = this.artic.x, vel = this.artic.v;
    const k = tract.scale;
    let changed = false;
    const lim = -this.maxPenetration * k;
    const fix = (d, n, kx, ky) => {
      if (!(d < lim)) return;
      changed = true;
      const depth = lim - d;
      const sx = (x[kx] > 0.5 ? 1 / 0.86 : 1) / k;
      const sy = 1 / k;
      x[kx] += n.x * depth * sx;
      x[ky] += n.y * depth * sy;
      const vn = vel[kx] * n.x / sx + vel[ky] * n.y / sy;
      if (vn < 0) {
        vel[kx] -= vn * n.x * sx;
        vel[ky] -= vn * n.y * sy;
      }
    };
    fix(tract.contactTip, tract.contactTipN, "ttX", "ttY");
    fix(tract.contactBody, tract.contactBodyN, "tbX", "tbY");
    return changed;
  }
  telemetry() {
    const air = this.airway;
    const nT = air.nPh + air.nOr;
    const artic = new Float32Array(ARTIC_KEYS.length);
    ARTIC_KEYS.forEach((k, i) => artic[i] = this.artic.x[k]);
    const rms = new Float32Array(nT);
    const c2 = Math.max(1, this.rmsCount);
    for (let k = 0; k < nT; k++) rms[k] = Math.sqrt(this.rmsAcc[k] / c2);
    this.rmsAcc.fill(0);
    this.rmsCount = 0;
    const ga = new Float32Array(SCOPE_POINTS);
    const gf = new Float32Array(SCOPE_POINTS);
    let start = (this.scopePos - 1024 + SCOPE_LEN) % SCOPE_LEN;
    let len = 1024;
    if (this.cycleIdx >= 3 && this.glottis.voicing > 0.2) {
      const c22 = this.cycleStarts[this.cycleIdx - 3 & 7];
      const c0 = this.cycleStarts[this.cycleIdx - 1 & 7];
      const span = (c0 - c22 + SCOPE_LEN) % SCOPE_LEN;
      if (span > 8 && span < SCOPE_LEN / 2) {
        start = c22;
        len = span;
      }
    }
    for (let i = 0; i < SCOPE_POINTS; i++) {
      const idx = (start + Math.floor(i * len / SCOPE_POINTS)) % SCOPE_LEN;
      ga[i] = this.scopeArea[idx];
      gf[i] = this.scopeFlow[idx];
    }
    let noiseLevel = 0;
    let noiseNode = -1;
    for (const s of air.net.noiseSources) {
      if (s.level > noiseLevel) {
        noiseLevel = s.level;
        noiseNode = s.src;
      }
    }
    const outRms = Math.sqrt(this.outAcc / Math.max(1, this.outCount));
    this.outAcc = 0;
    this.outCount = 0;
    return {
      artic,
      phAreas: Float32Array.from(air.phAreas),
      orAreas: Float32Array.from(air.orAreas),
      phLen: air.phLen,
      orLen: air.orLen,
      pressureRms: rms,
      flow: Float32Array.from(this.flowSm),
      velumPort: air.frame?.velumPort ?? 0,
      glottalArea: ga,
      glottalFlow: gf,
      f0: this.glottis.f0Now,
      voicing: this.glottis.voicing,
      pLung: this.pLung / CM_H2O,
      outRms,
      noiseLevel,
      noiseNode,
      gate: this.gate,
      clock: this.clock,
      active: this.score.activeAt(this.clock).filter((g) => g.label && g.label !== "breath" && g.label !== "pitch").map((g) => g.label).slice(0, 4)
    };
  }
};

// chimera-source/src/engine/phonetics/consonantTargets.generated.json
var consonantTargets_generated_default = {
  male: {
    \u0278: {
      lipAp: 0.032
    },
    \u03B2: {
      lipAp: 0.04
    },
    f: {
      lipAp: 0.016
    },
    v: {
      lipAp: 0.031
    },
    \u03B8: {
      ttY: 8.228
    },
    \u00F0: {
      ttY: 8.19
    },
    s: {
      ttY: 9.111
    },
    z: {
      ttY: 9.097
    },
    \u0283: {
      ttY: 9.513
    },
    \u0292: {
      ttY: 9.496
    },
    \u0282: {
      ttY: 9.73
    },
    \u0290: {
      ttY: 9.718
    },
    \u00E7: {
      tbY: 7.93
    },
    \u029D: {
      tbY: 7.918
    },
    x: {
      tbY: 7.364
    },
    \u0263: {
      tbY: 7.351
    },
    \u03C7: {
      tbY: 7.06
    },
    \u0281: {
      tbY: 7.048
    },
    \u0127: {
      tbX: 1.248
    },
    \u0295: {
      tbX: 1.285
    }
  },
  female: {
    \u0278: {
      lipAp: 0.033
    },
    \u03B2: {
      lipAp: 0.042
    },
    f: {
      lipAp: 0.013
    },
    v: {
      lipAp: 0.028
    },
    \u03B8: {
      ttY: 8.244
    },
    \u00F0: {
      ttY: 8.209
    },
    s: {
      ttY: 9.117
    },
    z: {
      ttY: 9.104
    },
    \u0283: {
      ttY: 9.522
    },
    \u0292: {
      ttY: 9.506
    },
    \u0282: {
      ttY: 9.738
    },
    \u0290: {
      ttY: 9.727
    },
    \u00E7: {
      tbY: 7.985
    },
    \u029D: {
      tbY: 7.973
    },
    x: {
      tbY: 7.428
    },
    \u0263: {
      tbY: 7.416
    },
    \u03C7: {
      tbY: 7.12
    },
    \u0281: {
      tbY: 7.109
    },
    \u0127: {
      tbX: 1.186
    },
    \u0295: {
      tbX: 1.22
    }
  },
  child: {
    \u0278: {
      lipAp: 0.045
    },
    \u03B2: {
      lipAp: 0.056
    },
    f: {
      lipAp: 8e-3
    },
    v: {
      lipAp: 0.022
    },
    \u03B8: {
      ttY: 8.272
    },
    \u00F0: {
      ttY: 8.245
    },
    s: {
      ttY: 9.126
    },
    z: {
      ttY: 9.114
    },
    \u0283: {
      ttY: 9.538
    },
    \u0292: {
      ttY: 9.525
    },
    \u0282: {
      ttY: 9.75
    },
    \u0290: {
      ttY: 9.739
    },
    \u00E7: {
      tbY: 8.043
    },
    \u029D: {
      tbY: 8.032
    },
    x: {
      tbY: 7.5
    },
    \u0263: {
      tbY: 7.488
    },
    \u03C7: {
      tbY: 7.186
    },
    \u0281: {
      tbY: 7.176
    },
    \u0127: {
      tbX: 1.106
    },
    \u0295: {
      tbX: 1.138
    }
  }
};

// chimera-source/src/engine/phonetics/inventory.ts
var TIP = ["ttX", "ttY"];
var BODY = ["tbX", "tbY"];
var LIPS = ["lipAp"];
function c(ipa, name, manner, voicing, place, targets, dominant, dur, extra = {}) {
  return { ipa, name, manner, voicing, place, targets, dominant, dur, ...extra };
}
var BILABIAL = { lipAp: -0.25 };
var ALV_STOP = { ttX: 6.25, ttY: 9.68 };
var POSTALV_STOP = { ttX: 5.75, ttY: 10 };
var RETRO_STOP = { ttX: 5.45, ttY: 10.05, ttCurl: 0.95 };
var PAL_STOP = { tbX: 3.75, tbY: 8.45 };
var VEL_STOP = { tbX: 2.3, tbY: 8.35, jaw: 0.7 };
var UVU_STOP = { tbX: 1.55, tbY: 7.6 };
var BASE = [
  // stops
  c("p", "voiceless bilabial stop", "stop", "voiceless", "bilabial", BILABIAL, LIPS, 0.085),
  c("b", "voiced bilabial stop", "stop", "voiced", "bilabial", BILABIAL, LIPS, 0.07),
  c("t", "voiceless alveolar stop", "stop", "voiceless", "alveolar", ALV_STOP, TIP, 0.075),
  c("d", "voiced alveolar stop", "stop", "voiced", "alveolar", ALV_STOP, TIP, 0.06),
  c("\u0288", "voiceless retroflex stop", "stop", "voiceless", "retroflex", RETRO_STOP, [...TIP, "ttCurl"], 0.075),
  c("\u0256", "voiced retroflex stop", "stop", "voiced", "retroflex", RETRO_STOP, [...TIP, "ttCurl"], 0.065),
  c("c", "voiceless palatal stop", "stop", "voiceless", "palatal", PAL_STOP, BODY, 0.08),
  c("\u025F", "voiced palatal stop", "stop", "voiced", "palatal", PAL_STOP, BODY, 0.07),
  c("k", "voiceless velar stop", "stop", "voiceless", "velar", VEL_STOP, ["tbY"], 0.08),
  c("g", "voiced velar stop", "stop", "voiced", "velar", VEL_STOP, ["tbY"], 0.07),
  c("q", "voiceless uvular stop", "stop", "voiceless", "uvular", UVU_STOP, BODY, 0.085),
  c("\u0262", "voiced uvular stop", "stop", "voiced", "uvular", UVU_STOP, BODY, 0.075),
  c("\u0294", "glottal stop", "glottal", "voiceless", "glottal", {}, [], 0.06, { glottal: "stop" }),
  // nasals
  c("m", "bilabial nasal", "nasal", "voiced", "bilabial", BILABIAL, LIPS, 0.075, { nasal: true }),
  c("\u0271", "labiodental nasal", "nasal", "voiced", "labiodental", { labiodental: 1, lipAp: -0.1 }, ["labiodental", "lipAp"], 0.075, { nasal: true }),
  c("n", "alveolar nasal", "nasal", "voiced", "alveolar", ALV_STOP, TIP, 0.07, { nasal: true }),
  c("\u0273", "retroflex nasal", "nasal", "voiced", "retroflex", RETRO_STOP, [...TIP, "ttCurl"], 0.07, { nasal: true }),
  c("\u0272", "palatal nasal", "nasal", "voiced", "palatal", PAL_STOP, BODY, 0.075, { nasal: true }),
  c("\u014B", "velar nasal", "nasal", "voiced", "velar", VEL_STOP, ["tbY"], 0.08, { nasal: true }),
  c("\u0274", "uvular nasal", "nasal", "voiced", "uvular", UVU_STOP, BODY, 0.08, { nasal: true }),
  // fricatives
  c("\u0278", "voiceless bilabial fricative", "fricative", "voiceless", "bilabial", { lipAp: 0.08 }, LIPS, 0.11, { area: 0.12, calKey: "lipAp" }),
  c("\u03B2", "voiced bilabial fricative", "fricative", "voiced", "bilabial", { lipAp: 0.1 }, LIPS, 0.09, { area: 0.15, calKey: "lipAp" }),
  c("f", "voiceless labiodental fricative", "fricative", "voiceless", "labiodental", { labiodental: 1, lipAp: 0.05 }, ["labiodental", "lipAp"], 0.11, { area: 0.11, calKey: "lipAp" }),
  c("v", "voiced labiodental fricative", "fricative", "voiced", "labiodental", { labiodental: 1, lipAp: 0.06 }, ["labiodental", "lipAp"], 0.08, { area: 0.13, calKey: "lipAp" }),
  c("\u03B8", "voiceless dental fricative", "fricative", "voiceless", "dental", { ttX: 6.85, ttY: 8.5 }, TIP, 0.11, { area: 0.15, calKey: "ttY" }),
  c("\xF0", "voiced dental fricative", "fricative", "voiced", "dental", { ttX: 6.85, ttY: 8.5 }, TIP, 0.07, { area: 0.17, calKey: "ttY" }),
  c("s", "voiceless alveolar fricative", "fricative", "voiceless", "alveolar", { ttX: 6.3, ttY: 9.15, jaw: 0.3 }, [...TIP, "jaw"], 0.12, { area: 0.085, calKey: "ttY" }),
  c("z", "voiced alveolar fricative", "fricative", "voiced", "alveolar", { ttX: 6.3, ttY: 9.15, jaw: 0.3 }, [...TIP, "jaw"], 0.09, { area: 0.1, calKey: "ttY" }),
  c("\u0283", "voiceless postalveolar fricative", "fricative", "voiceless", "postalveolar", { ttX: 5.7, ttY: 9.5, jaw: 0.35, lipProt: 0.75, lipWidth: 0.2 }, [...TIP, "jaw", "lipProt", "lipWidth"], 0.12, { area: 0.2, calKey: "ttY" }),
  c("\u0292", "voiced postalveolar fricative", "fricative", "voiced", "postalveolar", { ttX: 5.7, ttY: 9.5, jaw: 0.35, lipProt: 0.75, lipWidth: 0.2 }, [...TIP, "jaw", "lipProt", "lipWidth"], 0.09, { area: 0.22, calKey: "ttY" }),
  c("\u0282", "voiceless retroflex fricative", "fricative", "voiceless", "retroflex", { ttX: 5.45, ttY: 9.7, ttCurl: 0.9 }, [...TIP, "ttCurl"], 0.12, { area: 0.15, calKey: "ttY" }),
  c("\u0290", "voiced retroflex fricative", "fricative", "voiced", "retroflex", { ttX: 5.45, ttY: 9.7, ttCurl: 0.9 }, [...TIP, "ttCurl"], 0.09, { area: 0.17, calKey: "ttY" }),
  c("\xE7", "voiceless palatal fricative", "fricative", "voiceless", "palatal", { tbX: 3.75, tbY: 8.25 }, BODY, 0.12, { area: 0.14, calKey: "tbY" }),
  c("\u029D", "voiced palatal fricative", "fricative", "voiced", "palatal", { tbX: 3.75, tbY: 8.25 }, BODY, 0.09, { area: 0.16, calKey: "tbY" }),
  c("x", "voiceless velar fricative", "fricative", "voiceless", "velar", { tbX: 2.3, tbY: 7.7 }, ["tbY"], 0.12, { area: 0.18, calKey: "tbY" }),
  c("\u0263", "voiced velar fricative", "fricative", "voiced", "velar", { tbX: 2.3, tbY: 7.7 }, ["tbY"], 0.09, { area: 0.2, calKey: "tbY" }),
  c("\u03C7", "voiceless uvular fricative", "fricative", "voiceless", "uvular", { tbX: 1.55, tbY: 7.6 }, BODY, 0.12, { area: 0.2, calKey: "tbY" }),
  c("\u0281", "voiced uvular fricative", "fricative", "voiced", "uvular", { tbX: 1.55, tbY: 7.6 }, BODY, 0.09, { area: 0.22, calKey: "tbY" }),
  c("\u0127", "voiceless pharyngeal fricative", "fricative", "voiceless", "pharyngeal", { root: -0.95, tbX: 1.3, tbY: 6.2 }, ["root", "tbX", "tbY"], 0.12, { area: 0.25, calKey: "tbX" }),
  c("\u0295", "voiced pharyngeal fricative", "fricative", "voiced", "pharyngeal", { root: -0.95, tbX: 1.3, tbY: 6.2 }, ["root", "tbX", "tbY"], 0.09, { area: 0.3, calKey: "tbX" }),
  c("h", "voiceless glottal fricative", "glottal", "voiceless", "glottal", {}, [], 0.09, { glottal: "open" }),
  c("\u0266", "voiced glottal fricative", "glottal", "voiced", "glottal", {}, [], 0.08, { glottal: "breathy" }),
  c("\u026C", "voiceless lateral fricative", "fricative", "voiceless", "alveolar", { ...ALV_STOP, lateral: 0.35 }, [...TIP, "lateral"], 0.12),
  c("\u026E", "voiced lateral fricative", "fricative", "voiced", "alveolar", { ...ALV_STOP, lateral: 0.45 }, [...TIP, "lateral"], 0.09),
  // affricates
  c("ts", "voiceless alveolar affricate", "affricate", "voiceless", "alveolar", ALV_STOP, TIP, 0.14, { release: "s" }),
  c("dz", "voiced alveolar affricate", "affricate", "voiced", "alveolar", ALV_STOP, TIP, 0.12, { release: "z" }),
  c("t\u0283", "voiceless postalveolar affricate", "affricate", "voiceless", "postalveolar", { ...POSTALV_STOP, lipProt: 0.75, lipWidth: 0.2 }, [...TIP, "lipProt", "lipWidth"], 0.15, { release: "\u0283" }),
  c("d\u0292", "voiced postalveolar affricate", "affricate", "voiced", "postalveolar", { ...POSTALV_STOP, lipProt: 0.75, lipWidth: 0.2 }, [...TIP, "lipProt", "lipWidth"], 0.13, { release: "\u0292" }),
  c("pf", "voiceless labiodental affricate", "affricate", "voiceless", "labiodental", BILABIAL, LIPS, 0.14, { release: "f" }),
  // approximants, laterals, taps, trills
  c("w", "labial-velar approximant", "approximant", "voiced", "labial-velar", { lipAp: 0.28, lipProt: 1, lipWidth: 0.05, tbX: 2.45, tbY: 7.45 }, ["lipAp", "lipProt", "lipWidth", "tbX", "tbY"], 0.06),
  c("\u028B", "labiodental approximant", "approximant", "voiced", "labiodental", { labiodental: 0.9, lipAp: 0.25 }, ["labiodental", "lipAp"], 0.06),
  c("\u0279", "alveolar approximant", "approximant", "voiced", "postalveolar", { ttX: 5.35, ttY: 9.35, ttCurl: 0.85, lipProt: 0.5, lipWidth: 0.3, root: -0.6, tbX: 2.3, tbY: 7.1 }, ["ttX", "ttY", "ttCurl", "lipProt", "lipWidth", "root"], 0.065),
  c("\u027B", "retroflex approximant", "approximant", "voiced", "retroflex", { ttX: 5.4, ttY: 9.55, ttCurl: 1 }, [...TIP, "ttCurl"], 0.065),
  c("j", "palatal approximant", "approximant", "voiced", "palatal", { tbX: 3.8, tbY: 7.95, jaw: 0.25 }, BODY, 0.055),
  c("\u0270", "velar approximant", "approximant", "voiced", "velar", { tbX: 2.35, tbY: 7.45 }, BODY, 0.06),
  c("l", "alveolar lateral approximant", "lateral", "voiced", "alveolar", { ...ALV_STOP, lateral: 1 }, [...TIP, "lateral"], 0.065),
  c("\u026B", "velarised lateral", "lateral", "voiced", "alveolar", { ...ALV_STOP, lateral: 1, tbX: 1.9, tbY: 6.8 }, [...TIP, "lateral", "tbX", "tbY"], 0.075),
  c("\u026D", "retroflex lateral", "lateral", "voiced", "retroflex", { ...RETRO_STOP, lateral: 1 }, [...TIP, "ttCurl", "lateral"], 0.065),
  c("\u028E", "palatal lateral", "lateral", "voiced", "palatal", { ...PAL_STOP, lateral: 1 }, [...BODY, "lateral"], 0.07),
  c("\u027E", "alveolar tap", "tap", "voiced", "alveolar", ALV_STOP, TIP, 0.025),
  c("\u027D", "retroflex flap", "tap", "voiced", "retroflex", RETRO_STOP, [...TIP, "ttCurl"], 0.03),
  c("r", "alveolar trill", "trill", "voiced", "alveolar", { ttX: 6.25, ttY: 9.45 }, TIP, 0.11),
  c("\u0280", "uvular trill", "trill", "voiced", "uvular", { tbX: 1.55, tbY: 7.85 }, BODY, 0.11),
  c("\u0299", "bilabial trill", "trill", "voiced", "bilabial", { lipAp: 0.02 }, LIPS, 0.12)
];
var CAL = consonantTargets_generated_default;
var byIpa = new Map(BASE.map((p) => [p.ipa, p]));
function phoneme(ipa, body = "male") {
  const p = byIpa.get(ipa);
  if (!p) return void 0;
  const cal = CAL[body]?.[ipa];
  return cal ? { ...p, targets: { ...p.targets, ...cal } } : p;
}
var CONSONANT_SYMBOLS = BASE.map((p) => p.ipa);

// chimera-source/src/engine/phonetics/durations.ts
var T = {
  // vowels
  i: [155, 55],
  \u026A: [135, 40],
  e: [190, 70],
  e\u026A: [190, 70],
  \u025B: [150, 70],
  \u00E6: [230, 80],
  a: [230, 80],
  \u0251: [240, 100],
  \u0252: [240, 100],
  \u0254: [240, 100],
  o: [220, 80],
  o\u028A: [220, 80],
  \u028A: [160, 60],
  u: [210, 70],
  \u028C: [140, 60],
  \u0259: [120, 60],
  \u025A: [180, 80],
  \u025D: [180, 80],
  a\u026A: [250, 150],
  a\u028A: [240, 100],
  \u0254\u026A: [280, 150],
  \u0268: [110, 40],
  // consonants
  p: [85, 50],
  t: [75, 50],
  k: [80, 60],
  b: [85, 60],
  d: [75, 50],
  g: [80, 60],
  \u0294: [40, 30],
  t\u0283: [70, 50],
  d\u0292: [50, 30],
  f: [100, 80],
  v: [60, 40],
  \u03B8: [90, 60],
  \u00F0: [50, 30],
  s: [105, 60],
  z: [75, 40],
  \u0283: [105, 80],
  \u0292: [70, 40],
  h: [80, 20],
  m: [70, 60],
  n: [60, 50],
  \u014B: [95, 45],
  l: [80, 40],
  \u026B: [80, 40],
  \u0279: [80, 30],
  w: [80, 60],
  j: [80, 40],
  \u027E: [20, 20]
};
function klattDurations(segs, info) {
  const n = segs.length;
  const inf = segs.map(info);
  const word = new Array(n);
  const wordStart = [];
  let w = 0;
  for (let i = 0; i < n; i++) {
    if (i === 0 || segs[i - 1].wordEnd) wordStart.push(i);
    word[i] = wordStart.length - 1;
    if (segs[i].wordEnd) w++;
  }
  void w;
  const vowelsInWord = /* @__PURE__ */ new Map();
  for (let i = 0; i < n; i++) if (inf[i].vowel) vowelsInWord.set(word[i], (vowelsInWord.get(word[i]) ?? 0) + 1);
  let lastVowel = -1;
  for (let i = 0; i < n; i++) if (inf[i].vowel) lastVowel = i;
  return segs.map((s, i) => {
    if (s.dur !== void 0) return s.dur;
    const [inh0, min0] = T[s.ipa] ?? [1e3 * (inf[i].dur ?? 0.08), 600 * (inf[i].dur ?? 0.08)];
    let inh = inh0, min = min0, p = 1;
    if (inf[i].vowel) {
      const stress = s.stress ?? 0;
      const finalSyl = i === lastVowel;
      let wordFinalSyl = true;
      for (let k = i + 1; k < n && word[k] === word[i]; k++) if (inf[k].vowel) wordFinalSyl = false;
      if (finalSyl) p *= 1.4;
      else p *= 0.6;
      if (!wordFinalSyl) p *= 0.85;
      if ((vowelsInWord.get(word[i]) ?? 1) > 1) p *= 0.8;
      if (stress === 0) {
        min *= 0.5;
        p *= 0.7;
      }
      const nx = i + 1 < n && word[i + 1] === word[i] && !inf[i + 1].vowel ? inf[i + 1] : null;
      if (nx) {
        let f = 1;
        if (nx.manner === "fricative") f = nx.voiced ? 1.6 : 1;
        else if (nx.manner === "stop" || nx.manner === "affricate") f = nx.voiced ? 1.2 : 0.7;
        else if (nx.manner === "nasal") f = 0.85;
        p *= finalSyl ? f : 0.7 + 0.3 * f;
      }
      if (i + 1 < n && inf[i + 1].vowel) p *= 1.2;
      if (i > 0 && inf[i - 1].vowel) p *= 0.7;
      let d = min + (inh - min) * p;
      const pv = i > 0 ? inf[i - 1] : null;
      if (stress > 0 && pv && pv.manner === "stop" && !pv.voiced) d += 20;
      return d / 1e3;
    }
    const wordInitial = i === wordStart[word[i]];
    if (i > lastVowel && (inf[i].manner === "nasal" || inf[i].manner === "lateral" || inf[i].manner === "approximant")) p *= 1.4;
    if (!wordInitial) p *= 0.85;
    const prevC = i > 0 && !inf[i - 1].vowel;
    const nextC = i + 1 < n && !inf[i + 1].vowel;
    if (prevC && nextC) p *= 0.5;
    else if (prevC || nextC) p *= 0.7;
    return (min + (inh - min) * p) / 1e3;
  });
}

// chimera-source/src/engine/phonetics/vowelTargets.generated.json
var vowelTargets_generated_default = {
  male: {
    i: {
      artic: {
        tbX: 3.668,
        tbY: 7.744,
        jaw: 0.438,
        lipAp: 1.065,
        lipProt: 0,
        lipWidth: 1,
        root: 0.548,
        larynx: 0.818,
        ttX: 6.531,
        ttY: 7.268,
        ttCurl: 0
      },
      formants: [
        337,
        2236,
        2905,
        3911
      ],
      target: [
        342,
        2322,
        3e3
      ],
      err: [
        -1.5,
        -3.7,
        -3.2
      ]
    },
    \u026A: {
      artic: {
        tbX: 3.633,
        tbY: 7.412,
        jaw: 0.63,
        lipAp: 1.201,
        lipProt: 0,
        lipWidth: 1,
        root: 0.039,
        larynx: 0.244,
        ttX: 6.45,
        ttY: 6.981,
        ttCurl: 0
      },
      formants: [
        423,
        2016,
        2599,
        3689
      ],
      target: [
        427,
        2034,
        2684
      ],
      err: [
        -0.9,
        -0.9,
        -3.1
      ]
    },
    e: {
      artic: {
        tbX: 3.598,
        tbY: 7.247,
        jaw: 0.861,
        lipAp: 1.395,
        lipProt: 0,
        lipWidth: 1,
        root: 0.257,
        larynx: 0.497,
        ttX: 6.35,
        ttY: 6.719,
        ttCurl: 0
      },
      formants: [
        466,
        2005,
        2598,
        3782
      ],
      target: [
        476,
        2089,
        2691
      ],
      err: [
        -2,
        -4,
        -3.4
      ]
    },
    \u025B: {
      artic: {
        tbX: 3.416,
        tbY: 6.575,
        jaw: 1.155,
        lipAp: 1.597,
        lipProt: 0,
        lipWidth: 1,
        root: 0.06,
        larynx: 0.331,
        ttX: 6.174,
        ttY: 6.228,
        ttCurl: 0
      },
      formants: [
        572,
        1776,
        2547,
        3714
      ],
      target: [
        580,
        1799,
        2605
      ],
      err: [
        -1.4,
        -1.3,
        -2.2
      ]
    },
    \u00E6: {
      artic: {
        tbX: 3.265,
        tbY: 6.226,
        jaw: 1.587,
        lipAp: 1.925,
        lipProt: 0,
        lipWidth: 1,
        root: -0.106,
        larynx: 0.353,
        ttX: 5.938,
        ttY: 5.736,
        ttCurl: 0
      },
      formants: [
        626,
        1714,
        2556,
        3770
      ],
      target: [
        640,
        1760,
        2500
      ],
      err: [
        -2.2,
        -2.6,
        2.2
      ]
    },
    a: {
      artic: {
        tbX: 2.305,
        tbY: 5.715,
        jaw: 1.764,
        lipAp: 2,
        lipProt: 0,
        lipWidth: 1,
        root: -0.292,
        larynx: 0.351,
        ttX: 5.566,
        ttY: 5.407,
        ttCurl: 0
      },
      formants: [
        733,
        1454,
        2520,
        3983
      ],
      target: [
        780,
        1450,
        2550
      ],
      err: [
        -6,
        0.3,
        -1.2
      ]
    },
    \u0251: {
      artic: {
        tbX: 2.027,
        tbY: 5.707,
        jaw: 1.759,
        lipAp: 2,
        lipProt: 0,
        lipWidth: 1,
        root: -0.246,
        larynx: 0.181,
        ttX: 5.485,
        ttY: 5.409,
        ttCurl: 0
      },
      formants: [
        740,
        1338,
        2507,
        3966
      ],
      target: [
        768,
        1333,
        2522
      ],
      err: [
        -3.6,
        0.3,
        -0.6
      ]
    },
    \u0252: {
      artic: {
        tbX: 1.366,
        tbY: 5.803,
        jaw: 1.559,
        lipAp: 0.959,
        lipProt: 0.343,
        lipWidth: 0.48,
        root: -0.157,
        larynx: -0.032,
        ttX: 5.381,
        ttY: 5.611,
        ttCurl: 0
      },
      formants: [
        607,
        891,
        2471,
        3934
      ],
      target: [
        620,
        880,
        2500
      ],
      err: [
        -2,
        1.3,
        -1.2
      ]
    },
    \u0254: {
      artic: {
        tbX: 1.504,
        tbY: 6.109,
        jaw: 1.143,
        lipAp: 0.836,
        lipProt: 0.311,
        lipWidth: 0.532,
        root: -0.273,
        larynx: 0.165,
        ttX: 5.605,
        ttY: 6.076,
        ttCurl: 1e-3
      },
      formants: [
        628,
        1010,
        2418,
        3940
      ],
      target: [
        652,
        997,
        2538
      ],
      err: [
        -3.7,
        1.3,
        -4.7
      ]
    },
    o: {
      artic: {
        tbX: 1.77,
        tbY: 6.937,
        jaw: 0.919,
        lipAp: 0.233,
        lipProt: 1.399,
        lipWidth: 0.302,
        root: 0.496,
        larynx: 0.421,
        ttX: 5.778,
        ttY: 6.56,
        ttCurl: 0
      },
      formants: [
        491,
        924,
        2236,
        3714
      ],
      target: [
        497,
        910,
        2459
      ],
      err: [
        -1.3,
        1.5,
        -9.1
      ]
    },
    \u028A: {
      artic: {
        tbX: 2.343,
        tbY: 7.161,
        jaw: 0.528,
        lipAp: 0.44,
        lipProt: 1.387,
        lipWidth: 0.254,
        root: 0.448,
        larynx: 0.393,
        ttX: 6.101,
        ttY: 6.983,
        ttCurl: 0
      },
      formants: [
        467,
        1125,
        2272,
        3685
      ],
      target: [
        469,
        1122,
        2434
      ],
      err: [
        -0.4,
        0.3,
        -6.6
      ]
    },
    u: {
      artic: {
        tbX: 2.426,
        tbY: 7.432,
        jaw: 0.196,
        lipAp: 0.3,
        lipProt: 1.4,
        lipWidth: 0.067,
        root: 0.446,
        larynx: 0.284,
        ttX: 6.243,
        ttY: 7.376,
        ttCurl: 0
      },
      formants: [
        378,
        997,
        2249,
        3733
      ],
      target: [
        378,
        997,
        2343
      ],
      err: [
        0,
        0,
        -4
      ]
    },
    \u028C: {
      artic: {
        tbX: 1.96,
        tbY: 6.199,
        jaw: 0.935,
        lipAp: 0.693,
        lipProt: 0,
        lipWidth: 0.651,
        root: 0.24,
        larynx: 0.059,
        ttX: 5.828,
        ttY: 6.29,
        ttCurl: 1e-3
      },
      formants: [
        622,
        1212,
        2393,
        3816
      ],
      target: [
        623,
        1200,
        2550
      ],
      err: [
        -0.1,
        1,
        -6.2
      ]
    },
    \u0259: {
      artic: {
        tbX: 2.936,
        tbY: 6.647,
        jaw: 0.503,
        lipAp: 0.31,
        lipProt: 0,
        lipWidth: 0.54,
        root: 0.393,
        larynx: 0.153,
        ttX: 6.288,
        ttY: 6.826,
        ttCurl: 0
      },
      formants: [
        502,
        1456,
        2356,
        3618
      ],
      target: [
        500,
        1450,
        2450
      ],
      err: [
        0.5,
        0.4,
        -3.9
      ]
    },
    \u0250: {
      artic: {
        tbX: 2.391,
        tbY: 6.042,
        jaw: 1.348,
        lipAp: 1.007,
        lipProt: 0,
        lipWidth: 0.667,
        root: 0.161,
        larynx: -4e-3,
        ttX: 5.783,
        ttY: 5.875,
        ttCurl: 0
      },
      formants: [
        638,
        1372,
        2405,
        3754
      ],
      target: [
        640,
        1350,
        2500
      ],
      err: [
        -0.3,
        1.6,
        -3.8
      ]
    },
    \u025D: {
      artic: {
        tbX: 2.733,
        tbY: 7.236,
        jaw: 0.762,
        lipAp: 0.645,
        lipProt: 0.596,
        lipWidth: 0.336,
        root: -0.9,
        larynx: -0.886,
        ttX: 5.73,
        ttY: 8.802,
        ttCurl: 1
      },
      formants: [
        466,
        1362,
        1819,
        3075
      ],
      target: [
        474,
        1379,
        1710
      ],
      err: [
        -1.7,
        -1.2,
        6.4
      ]
    },
    y: {
      artic: {
        tbX: 3.478,
        tbY: 7.838,
        jaw: 0.203,
        lipAp: 0.3,
        lipProt: 1.371,
        lipWidth: 0.3,
        root: 0.039,
        larynx: 0.039,
        ttX: 6.557,
        ttY: 7.513,
        ttCurl: 0
      },
      formants: [
        300,
        1800,
        2135,
        3678
      ],
      target: [
        300,
        1800,
        2150
      ],
      err: [
        -0.1,
        0,
        -0.7
      ]
    },
    \u00F8: {
      artic: {
        tbX: 3.461,
        tbY: 7.301,
        jaw: 0.61,
        lipAp: 0.323,
        lipProt: 0.598,
        lipWidth: 0.01,
        root: 0.173,
        larynx: 0.094,
        ttX: 6.406,
        ttY: 6.96,
        ttCurl: 0
      },
      formants: [
        390,
        1551,
        2213,
        3439
      ],
      target: [
        390,
        1550,
        2250
      ],
      err: [
        0.1,
        0,
        -1.6
      ]
    },
    \u0153: {
      artic: {
        tbX: 3.029,
        tbY: 6.635,
        jaw: 1.034,
        lipAp: 0.685,
        lipProt: 0.637,
        lipWidth: 0.301,
        root: 0.151,
        larynx: 0.093,
        ttX: 6.109,
        ttY: 6.353,
        ttCurl: 0
      },
      formants: [
        518,
        1463,
        2295,
        3513
      ],
      target: [
        520,
        1450,
        2350
      ],
      err: [
        -0.5,
        0.9,
        -2.3
      ]
    },
    \u0268: {
      artic: {
        tbX: 2.939,
        tbY: 7.71,
        jaw: 0.188,
        lipAp: 0.191,
        lipProt: 2e-3,
        lipWidth: 1,
        root: 0.669,
        larynx: 0.241,
        ttX: 6.399,
        ttY: 7.483,
        ttCurl: 1e-3
      },
      formants: [
        331,
        1600,
        2272,
        3778
      ],
      target: [
        330,
        1600,
        2400
      ],
      err: [
        0.3,
        0,
        -5.3
      ]
    },
    \u026F: {
      artic: {
        tbX: 2.725,
        tbY: 7.631,
        jaw: 0.175,
        lipAp: 0.177,
        lipProt: 0.35,
        lipWidth: 0.55,
        root: 0.702,
        larynx: 0.273,
        ttX: 6.34,
        ttY: 7.465,
        ttCurl: 0
      },
      formants: [
        341,
        1350,
        2284,
        3773
      ],
      target: [
        340,
        1350,
        2400
      ],
      err: [
        0.4,
        0,
        -4.8
      ]
    },
    \u0264: {
      artic: {
        tbX: 2.258,
        tbY: 7.257,
        jaw: 0.637,
        lipAp: 0.465,
        lipProt: 0.352,
        lipWidth: 0.545,
        root: 0.642,
        larynx: 0.392,
        ttX: 6.035,
        ttY: 6.921,
        ttCurl: 0
      },
      formants: [
        461,
        1251,
        2284,
        3720
      ],
      target: [
        460,
        1250,
        2450
      ],
      err: [
        0.2,
        0.1,
        -6.8
      ]
    }
  },
  female: {
    i: {
      artic: {
        tbX: 3.746,
        tbY: 7.655,
        jaw: 0.508,
        lipAp: 1.132,
        lipProt: 0,
        lipWidth: 1,
        root: 0.332,
        larynx: 1.016,
        ttX: 6.529,
        ttY: 7.175,
        ttCurl: 0
      },
      formants: [
        428,
        2670,
        3235,
        4543
      ],
      target: [
        437,
        2761,
        3372
      ],
      err: [
        -2,
        -3.3,
        -4.1
      ]
    },
    \u026A: {
      artic: {
        tbX: 3.65,
        tbY: 7.423,
        jaw: 0.587,
        lipAp: 1.16,
        lipProt: 0,
        lipWidth: 1,
        root: 0.07,
        larynx: 0.165,
        ttX: 6.471,
        ttY: 7.023,
        ttCurl: 0
      },
      formants: [
        481,
        2357,
        2967,
        4299
      ],
      target: [
        483,
        2365,
        3053
      ],
      err: [
        -0.5,
        -0.3,
        -2.8
      ]
    },
    e: {
      artic: {
        tbX: 3.577,
        tbY: 7.384,
        jaw: 0.918,
        lipAp: 1.451,
        lipProt: 0,
        lipWidth: 1,
        root: 0.105,
        larynx: 0.81,
        ttX: 6.321,
        ttY: 6.716,
        ttCurl: 0
      },
      formants: [
        522,
        2406,
        2999,
        4453
      ],
      target: [
        536,
        2530,
        3047
      ],
      err: [
        -2.6,
        -4.9,
        -1.6
      ]
    },
    \u025B: {
      artic: {
        tbX: 3.101,
        tbY: 6.531,
        jaw: 1.277,
        lipAp: 1.705,
        lipProt: 0,
        lipWidth: 1,
        root: -0.077,
        larynx: 0.746,
        ttX: 6.027,
        ttY: 6.106,
        ttCurl: 0
      },
      formants: [
        713,
        2033,
        2971,
        4475
      ],
      target: [
        731,
        2058,
        2979
      ],
      err: [
        -2.5,
        -1.2,
        -0.3
      ]
    },
    \u00E6: {
      artic: {
        tbX: 3.644,
        tbY: 6.45,
        jaw: 1.565,
        lipAp: 1.916,
        lipProt: 0,
        lipWidth: 1,
        root: -0.03,
        larynx: 0.806,
        ttX: 6.061,
        ttY: 5.832,
        ttCurl: 0
      },
      formants: [
        657,
        2204,
        3124,
        4472
      ],
      target: [
        669,
        2349,
        2972
      ],
      err: [
        -1.8,
        -6.2,
        5.1
      ]
    },
    a: {
      artic: {
        tbX: 2.222,
        tbY: 5.785,
        jaw: 1.778,
        lipAp: 2,
        lipProt: 0,
        lipWidth: 1,
        root: -0.311,
        larynx: 0.626,
        ttX: 5.535,
        ttY: 5.42,
        ttCurl: 0
      },
      formants: [
        840,
        1735,
        2887,
        4545
      ],
      target: [
        913,
        1740,
        2933
      ],
      err: [
        -8,
        -0.3,
        -1.6
      ]
    },
    \u0251: {
      artic: {
        tbX: 1.858,
        tbY: 5.835,
        jaw: 1.853,
        lipAp: 2,
        lipProt: 0,
        lipWidth: 1,
        root: -0.534,
        larynx: 0.506,
        ttX: 5.389,
        ttY: 5.375,
        ttCurl: 0
      },
      formants: [
        858,
        1553,
        2820,
        4543
      ],
      target: [
        936,
        1551,
        2815
      ],
      err: [
        -8.4,
        0.1,
        0.2
      ]
    },
    \u0252: {
      artic: {
        tbX: 1.332,
        tbY: 5.86,
        jaw: 1.486,
        lipAp: 0.993,
        lipProt: 0.318,
        lipWidth: 0.519,
        root: -0.18,
        larynx: 5e-3,
        ttX: 5.403,
        ttY: 5.694,
        ttCurl: 1e-3
      },
      formants: [
        704,
        1069,
        2757
      ],
      target: [
        725,
        1056,
        2875
      ],
      err: [
        -2.9,
        1.2,
        -4.1
      ]
    },
    \u0254: {
      artic: {
        tbX: 1.403,
        tbY: 6.232,
        jaw: 1.253,
        lipAp: 0.895,
        lipProt: 0.285,
        lipWidth: 0.582,
        root: -0.57,
        larynx: 0.24,
        ttX: 5.528,
        ttY: 6.022,
        ttCurl: 0
      },
      formants: [
        728,
        1162,
        2700
      ],
      target: [
        781,
        1136,
        2824
      ],
      err: [
        -6.7,
        2.3,
        -4.4
      ]
    },
    o: {
      artic: {
        tbX: 1.879,
        tbY: 7.125,
        jaw: 0.994,
        lipAp: 0.304,
        lipProt: 1.4,
        lipWidth: 0.304,
        root: 0.269,
        larynx: 0.469,
        ttX: 5.781,
        ttY: 6.56,
        ttCurl: 0
      },
      formants: [
        546,
        1048,
        2643,
        4234
      ],
      target: [
        555,
        1035,
        2828
      ],
      err: [
        -1.6,
        1.2,
        -6.5
      ]
    },
    \u028A: {
      artic: {
        tbX: 2.34,
        tbY: 7.274,
        jaw: 0.571,
        lipAp: 0.374,
        lipProt: 1.4,
        lipWidth: 0.301,
        root: 0.343,
        larynx: 0.395,
        ttX: 6.084,
        ttY: 6.985,
        ttCurl: 0
      },
      formants: [
        517,
        1229,
        2713,
        4316
      ],
      target: [
        519,
        1225,
        2827
      ],
      err: [
        -0.5,
        0.3,
        -4
      ]
    },
    u: {
      artic: {
        tbX: 2.256,
        tbY: 7.388,
        jaw: 0.263,
        lipAp: 0.194,
        lipProt: 1.4,
        lipWidth: 0.301,
        root: 0.206,
        larynx: 0.237,
        ttX: 6.17,
        ttY: 7.3,
        ttCurl: 0
      },
      formants: [
        457,
        1107,
        2657,
        4413
      ],
      target: [
        459,
        1105,
        2735
      ],
      err: [
        -0.4,
        0.2,
        -2.8
      ]
    },
    \u028C: {
      artic: {
        tbX: 1.891,
        tbY: 6.293,
        jaw: 1.053,
        lipAp: 0.894,
        lipProt: 0,
        lipWidth: 1,
        root: 0.178,
        larynx: 0.086,
        ttX: 5.759,
        ttY: 6.217,
        ttCurl: 0
      },
      formants: [
        748,
        1447,
        2729
      ],
      target: [
        753,
        1426,
        2933
      ],
      err: [
        -0.7,
        1.5,
        -7
      ]
    },
    \u0259: {
      artic: {
        tbX: 2.976,
        tbY: 6.838,
        jaw: 0.749,
        lipAp: 0.531,
        lipProt: 0,
        lipWidth: 0.544,
        root: 0.262,
        larynx: 0.111,
        ttX: 6.207,
        ttY: 6.675,
        ttCurl: 0
      },
      formants: [
        587,
        1745,
        2741,
        4248
      ],
      target: [
        585,
        1740,
        2818
      ],
      err: [
        0.4,
        0.3,
        -2.7
      ]
    },
    \u0250: {
      artic: {
        tbX: 2.392,
        tbY: 6.13,
        jaw: 1.393,
        lipAp: 1.124,
        lipProt: 0,
        lipWidth: 1,
        root: 0.139,
        larynx: 0.032,
        ttX: 5.763,
        ttY: 5.866,
        ttCurl: 0
      },
      formants: [
        744,
        1646,
        2769,
        4459
      ],
      target: [
        749,
        1620,
        2875
      ],
      err: [
        -0.6,
        1.6,
        -3.7
      ]
    },
    \u025D: {
      artic: {
        tbX: 2.683,
        tbY: 7.314,
        jaw: 0.664,
        lipAp: 0.651,
        lipProt: 0.587,
        lipWidth: 0.345,
        root: -0.9,
        larynx: -0.815,
        ttX: 5.752,
        ttY: 8.916,
        ttCurl: 1
      },
      formants: [
        513,
        1568,
        2171,
        3435
      ],
      target: [
        523,
        1588,
        1929
      ],
      err: [
        -1.9,
        -1.3,
        12.5
      ]
    },
    y: {
      artic: {
        tbX: 3.501,
        tbY: 7.868,
        jaw: 0.225,
        lipAp: 0.303,
        lipProt: 0.741,
        lipWidth: 0.303,
        root: -0.308,
        larynx: 0.213,
        ttX: 6.556,
        ttY: 7.505,
        ttCurl: 1e-3
      },
      formants: [
        350,
        2159,
        2514,
        4499
      ],
      target: [
        351,
        2160,
        2473
      ],
      err: [
        -0.2,
        -0.1,
        1.7
      ]
    },
    \u00F8: {
      artic: {
        tbX: 3.458,
        tbY: 7.421,
        jaw: 0.648,
        lipAp: 0.508,
        lipProt: 1.09,
        lipWidth: 0.265,
        root: -0.027,
        larynx: -0.027,
        ttX: 6.391,
        ttY: 6.968,
        ttCurl: 0
      },
      formants: [
        457,
        1859,
        2595,
        3971
      ],
      target: [
        456,
        1860,
        2588
      ],
      err: [
        0,
        0,
        0.3
      ]
    },
    \u0153: {
      artic: {
        tbX: 3.071,
        tbY: 6.652,
        jaw: 1.044,
        lipAp: 0.748,
        lipProt: 0.573,
        lipWidth: 0.379,
        root: -0.208,
        larynx: 0.166,
        ttX: 6.118,
        ttY: 6.351,
        ttCurl: 0
      },
      formants: [
        596,
        1732,
        2700,
        4145
      ],
      target: [
        608,
        1740,
        2703
      ],
      err: [
        -2.1,
        -0.5,
        -0.1
      ]
    },
    \u0268: {
      artic: {
        tbX: 2.866,
        tbY: 7.732,
        jaw: 0.195,
        lipAp: 0.644,
        lipProt: 0.35,
        lipWidth: 0.78,
        root: 0.339,
        larynx: 0.172,
        ttX: 6.376,
        ttY: 7.482,
        ttCurl: 0
      },
      formants: [
        386,
        1920,
        2698
      ],
      target: [
        386,
        1920,
        2760
      ],
      err: [
        0,
        0,
        -2.2
      ]
    },
    \u026F: {
      artic: {
        tbX: 2.648,
        tbY: 7.644,
        jaw: 0.182,
        lipAp: 0.263,
        lipProt: 0,
        lipWidth: 1,
        root: 0.364,
        larynx: 0.186,
        ttX: 6.314,
        ttY: 7.464,
        ttCurl: 0
      },
      formants: [
        399,
        1620,
        2699,
        4573
      ],
      target: [
        398,
        1620,
        2760
      ],
      err: [
        0.2,
        0,
        -2.2
      ]
    },
    \u0264: {
      artic: {
        tbX: 2.315,
        tbY: 7.3,
        jaw: 0.687,
        lipAp: 0.514,
        lipProt: 0,
        lipWidth: 0.837,
        root: 0.431,
        larynx: 0.283,
        ttX: 6.033,
        ttY: 6.891,
        ttCurl: 0
      },
      formants: [
        539,
        1500,
        2699,
        4488
      ],
      target: [
        538,
        1500,
        2818
      ],
      err: [
        0.2,
        0,
        -4.2
      ]
    }
  },
  child: {
    i: {
      artic: {
        tbX: 3.72,
        tbY: 7.753,
        jaw: 0.094,
        lipAp: 0.381,
        lipProt: 0,
        lipWidth: 0.636,
        root: 0.095,
        larynx: -2e-3,
        ttX: 6.665,
        ttY: 7.583,
        ttCurl: 1e-3
      },
      formants: [
        453,
        3102,
        3632
      ],
      target: [
        452,
        3081,
        3702
      ],
      err: [
        0.1,
        0.7,
        -1.9
      ]
    },
    \u026A: {
      artic: {
        tbX: 3.379,
        tbY: 7.696,
        jaw: 0.486,
        lipAp: 0.363,
        lipProt: 0,
        lipWidth: 0.55,
        root: 7e-3,
        larynx: -0.024,
        ttX: 6.427,
        ttY: 7.208,
        ttCurl: 0
      },
      formants: [
        512,
        2551,
        3416
      ],
      target: [
        511,
        2552,
        3403
      ],
      err: [
        0.1,
        0,
        0.4
      ]
    },
    e: {
      artic: {
        tbX: 3.484,
        tbY: 7.553,
        jaw: 0.678,
        lipAp: 0.704,
        lipProt: 0.351,
        lipWidth: 0.55,
        root: -0.202,
        larynx: -0.135,
        ttX: 6.387,
        ttY: 6.987,
        ttCurl: 0
      },
      formants: [
        564,
        2651,
        3386
      ],
      target: [
        564,
        2656,
        3323
      ],
      err: [
        0,
        -0.2,
        1.9
      ]
    },
    \u025B: {
      artic: {
        tbX: 3.124,
        tbY: 6.839,
        jaw: 1.113,
        lipAp: 1.132,
        lipProt: 0.355,
        lipWidth: 0.548,
        root: -0.3,
        larynx: -0.152,
        ttX: 6.104,
        ttY: 6.356,
        ttCurl: 0
      },
      formants: [
        745,
        2274,
        3402
      ],
      target: [
        749,
        2267,
        3310
      ],
      err: [
        -0.5,
        0.3,
        2.8
      ]
    },
    \u00E6: {
      artic: {
        tbX: 3.534,
        tbY: 6.687,
        jaw: 1.455,
        lipAp: 1.473,
        lipProt: 0.358,
        lipWidth: 0.547,
        root: -0.48,
        larynx: -0.227,
        ttX: 6.079,
        ttY: 6.009,
        ttCurl: 0
      },
      formants: [
        719,
        2469,
        3475
      ],
      target: [
        717,
        2501,
        3289
      ],
      err: [
        0.2,
        -1.3,
        5.7
      ]
    },
    a: {
      artic: {
        tbX: 2.076,
        tbY: 6.177,
        jaw: 1.952,
        lipAp: 2,
        lipProt: 0.323,
        lipWidth: 1,
        root: -0.56,
        larynx: -0.058,
        ttX: 5.407,
        ttY: 5.413,
        ttCurl: 0
      },
      formants: [
        987,
        1959,
        3333
      ],
      target: [
        1014,
        1929,
        3162
      ],
      err: [
        -2.6,
        1.6,
        5.4
      ]
    },
    \u0251: {
      artic: {
        tbX: 1.7,
        tbY: 6.233,
        jaw: 2.006,
        lipAp: 2,
        lipProt: 0.361,
        lipWidth: 0.761,
        root: -0.9,
        larynx: -0.345,
        ttX: 5.267,
        ttY: 5.387,
        ttCurl: 0
      },
      formants: [
        985,
        1709,
        3214
      ],
      target: [
        1002,
        1688,
        2950
      ],
      err: [
        -1.7,
        1.2,
        9
      ]
    },
    \u0252: {
      artic: {
        tbX: 1.2,
        tbY: 6.165,
        jaw: 1.787,
        lipAp: 0.947,
        lipProt: 1.075,
        lipWidth: 0.476,
        root: -0.056,
        larynx: -0.217,
        ttX: 5.224,
        ttY: 5.545,
        ttCurl: 0
      },
      formants: [
        791,
        1203,
        3264
      ],
      target: [
        806,
        1170,
        3100
      ],
      err: [
        -1.9,
        2.8,
        5.3
      ]
    },
    \u0254: {
      artic: {
        tbX: 1.22,
        tbY: 6.771,
        jaw: 1.398,
        lipAp: 0.761,
        lipProt: 1.031,
        lipWidth: 0.459,
        root: -0.453,
        larynx: -0.052,
        ttX: 5.41,
        ttY: 6.088,
        ttCurl: 1e-3
      },
      formants: [
        788,
        1229,
        3098
      ],
      target: [
        803,
        1210,
        2982
      ],
      err: [
        -1.9,
        1.6,
        3.9
      ]
    },
    o: {
      artic: {
        tbX: 1.862,
        tbY: 7.266,
        jaw: 0.787,
        lipAp: 0.129,
        lipProt: 1.188,
        lipWidth: 0.301,
        root: -0.587,
        larynx: -0.227,
        ttX: 5.858,
        ttY: 6.79,
        ttCurl: 0
      },
      formants: [
        596,
        1139,
        3066
      ],
      target: [
        597,
        1137,
        2987
      ],
      err: [
        -0.2,
        0.2,
        2.6
      ]
    },
    \u028A: {
      artic: {
        tbX: 2.335,
        tbY: 7.487,
        jaw: 0.498,
        lipAp: 0.368,
        lipProt: 0.6,
        lipWidth: 0.266,
        root: -0.495,
        larynx: -0.248,
        ttX: 6.109,
        ttY: 7.124,
        ttCurl: 0
      },
      formants: [
        568,
        1490,
        3162
      ],
      target: [
        568,
        1490,
        3072
      ],
      err: [
        0.1,
        0,
        2.9
      ]
    },
    u: {
      artic: {
        tbX: 2.334,
        tbY: 7.569,
        jaw: 0.166,
        lipAp: 0.3,
        lipProt: 0.651,
        lipWidth: 0.057,
        root: -0.652,
        larynx: -0.325,
        ttX: 6.226,
        ttY: 7.452,
        ttCurl: 0
      },
      formants: [
        495,
        1344,
        3081
      ],
      target: [
        494,
        1345,
        2988
      ],
      err: [
        0.2,
        -0.1,
        3.1
      ]
    },
    \u028C: {
      artic: {
        tbX: 1.915,
        tbY: 7.103,
        jaw: 0.882,
        lipAp: 0.578,
        lipProt: 0.373,
        lipWidth: 0.512,
        root: -0.172,
        larynx: -0.16,
        ttX: 5.837,
        ttY: 6.65,
        ttCurl: 0
      },
      formants: [
        749,
        1565,
        3212
      ],
      target: [
        749,
        1546,
        3145
      ],
      err: [
        -0.1,
        1.2,
        2.1
      ]
    },
    \u0259: {
      artic: {
        tbX: 2.54,
        tbY: 7.427,
        jaw: 0.801,
        lipAp: 0.56,
        lipProt: 0.359,
        lipWidth: 1,
        root: -0.519,
        larynx: -0.357,
        ttX: 6.056,
        ttY: 6.834,
        ttCurl: 0
      },
      formants: [
        652,
        1937,
        3146
      ],
      target: [
        650,
        1929,
        3038
      ],
      err: [
        0.4,
        0.4,
        3.6
      ]
    },
    \u0250: {
      artic: {
        tbX: 2.235,
        tbY: 6.605,
        jaw: 1.373,
        lipAp: 0.981,
        lipProt: 0.38,
        lipWidth: 0.513,
        root: -0.317,
        larynx: -0.295,
        ttX: 5.726,
        ttY: 6.05,
        ttCurl: 0
      },
      formants: [
        832,
        1827,
        3247
      ],
      target: [
        832,
        1796,
        3100
      ],
      err: [
        0,
        1.8,
        4.7
      ]
    },
    \u025D: {
      artic: {
        tbX: 1.908,
        tbY: 6.905,
        jaw: 0.05,
        lipAp: 0.12,
        lipProt: 1.4,
        lipWidth: 0.341,
        root: -0.9,
        larynx: -1.013,
        ttX: 5.736,
        ttY: 9.324,
        ttCurl: 1
      },
      formants: [
        569,
        1670,
        2411,
        3631
      ],
      target: [
        586,
        1719,
        2143
      ],
      err: [
        -2.8,
        -2.9,
        12.5
      ]
    },
    y: {
      artic: {
        tbX: 3.55,
        tbY: 7.97,
        jaw: 0.241,
        lipAp: 0.183,
        lipProt: 1.024,
        lipWidth: 0.302,
        root: -0.9,
        larynx: 0.122,
        ttX: 6.565,
        ttY: 7.524,
        ttCurl: 0
      },
      formants: [
        389,
        2394,
        3127
      ],
      target: [
        390,
        2394,
        2666
      ],
      err: [
        -0.2,
        0,
        17.3
      ]
    },
    \u00F8: {
      artic: {
        tbX: 3.451,
        tbY: 7.637,
        jaw: 0.697,
        lipAp: 0.285,
        lipProt: 1.4,
        lipWidth: 0.302,
        root: -0.9,
        larynx: -0.599,
        ttX: 6.37,
        ttY: 7,
        ttCurl: 0
      },
      formants: [
        507,
        2058,
        2971
      ],
      target: [
        507,
        2062,
        2790
      ],
      err: [
        0,
        -0.2,
        6.5
      ]
    },
    \u0153: {
      artic: {
        tbX: 2.999,
        tbY: 6.988,
        jaw: 1.197,
        lipAp: 0.695,
        lipProt: 1.169,
        lipWidth: 0.319,
        root: -0.9,
        larynx: -0.46,
        ttX: 6.031,
        ttY: 6.336,
        ttCurl: 0
      },
      formants: [
        671,
        1932,
        3082
      ],
      target: [
        676,
        1929,
        2914
      ],
      err: [
        -0.8,
        0.2,
        5.8
      ]
    },
    \u0268: {
      artic: {
        tbX: 3.09,
        tbY: 7.892,
        jaw: 0.178,
        lipAp: 0.131,
        lipProt: 0,
        lipWidth: 0.804,
        root: -0.868,
        larynx: 0.161,
        ttX: 6.449,
        ttY: 7.554,
        ttCurl: 0
      },
      formants: [
        430,
        2128,
        3161
      ],
      target: [
        429,
        2128,
        2976
      ],
      err: [
        0.2,
        0,
        6.2
      ]
    },
    \u026F: {
      artic: {
        tbX: 2.712,
        tbY: 7.766,
        jaw: 0.155,
        lipAp: 0.198,
        lipProt: 0.352,
        lipWidth: 0.608,
        root: -0.55,
        larynx: -0.434,
        ttX: 6.343,
        ttY: 7.531,
        ttCurl: 0
      },
      formants: [
        446,
        1793,
        3097
      ],
      target: [
        442,
        1796,
        2976
      ],
      err: [
        1,
        -0.1,
        4.1
      ]
    },
    \u0264: {
      artic: {
        tbX: 1.934,
        tbY: 7.366,
        jaw: 0.721,
        lipAp: 0.816,
        lipProt: 0.095,
        lipWidth: 0.582,
        root: -0.442,
        larynx: -0.208,
        ttX: 5.905,
        ttY: 6.884,
        ttCurl: 0
      },
      formants: [
        598,
        1662,
        3114
      ],
      target: [
        598,
        1663,
        3038
      ],
      err: [
        0.1,
        0,
        2.5
      ]
    }
  }
};

// chimera-source/src/engine/phonetics/planner.ts
var EXHALE_LABEL = "exhale";
var VOWEL_KEYS = ["tbX", "tbY", "jaw", "lipAp", "lipProt", "lipWidth", "root", "larynx", "ttCurl"];
var VT = vowelTargets_generated_default;
var EXPAND = {
  a\u026A: ["a", "\u026A"],
  a\u028A: ["a", "\u028A"],
  \u0254\u026A: ["\u0254", "\u026A"],
  e\u026A: ["e", "i"],
  o\u028A: ["o", "u"],
  \u025A: ["\u025D"]
};
function diphthongParts(ipa) {
  const p = EXPAND[ipa];
  return p && p.length === 2 ? [p[0], p[1]] : null;
}
function isVowel(ipa, body = "male") {
  return !!VT[body]?.[ipa] || ipa in EXPAND;
}
function vowelArtic(ipa, body) {
  const v2 = VT[body]?.[ipa] ?? VT.male?.[ipa];
  if (!v2) return null;
  const out = {};
  for (const k of VOWEL_KEYS) if (v2.artic[k] !== void 0) out[k] = v2.artic[k];
  if ((v2.artic.ttCurl ?? 0) > 0.05) {
    if (v2.artic.ttX !== void 0) out.ttX = v2.artic.ttX;
    if (v2.artic.ttY !== void 0) out.ttY = v2.artic.ttY;
  }
  return out;
}
function planUtterance(input, o) {
  const rate = o.rate ?? 1;
  const body = o.body;
  const durs = klattDurations(input, (s) => {
    if (isVowel(s.ipa, body)) return { vowel: true };
    const d = phoneme(s.ipa, body);
    return { vowel: false, manner: d?.manner, voiced: d?.voicing === "voiced", dur: d?.dur };
  });
  const segs = [];
  input.forEach((s, si) => {
    if (EXPAND[s.ipa]) {
      const parts = EXPAND[s.ipa];
      const base = durs[si];
      parts.forEach((p, i) => segs.push({ ...s, ipa: p, dur: parts.length > 1 ? base * (i === 0 ? 0.55 : 0.45) : base, glideFrom: i > 0, wordEnd: i === parts.length - 1 ? s.wordEnd : false }));
    } else segs.push({ ...s, dur: durs[si] });
  });
  for (const s of segs) {
    const v2 = vowelArtic(s.ipa, body);
    if (v2) s.vowel = v2;
    else s.def = phoneme(s.ipa, body);
  }
  const gestures = [];
  const planned = [];
  let t = o.t0 + 0.06;
  const times = [];
  for (const s of segs) {
    let d;
    if (s.dur !== void 0) d = s.dur;
    else if (s.vowel) d = s.stress === 1 ? 0.17 : s.stress === 2 ? 0.13 : 0.095;
    else d = s.def?.dur ?? 0.08;
    d /= rate;
    times.push({ t0: t, t1: t + d });
    t += d;
  }
  const end = t;
  const vIdx = segs.map((s, i) => s.vowel ? i : -1).filter((i) => i >= 0);
  vIdx.forEach((i, n) => {
    const prev = n > 0 ? times[vIdx[n - 1]].t1 : times[i].t0 - 0.08;
    const next = n < vIdx.length - 1 ? times[vIdx[n + 1]].t0 : times[i].t1 + 0.08;
    const rIn = Math.max(0.03, 0.75 * (times[i].t0 - prev)) + 0.01;
    const rOut = Math.max(0.03, 0.4 * (next - times[i].t1)) + 0.01;
    gestures.push({ t0: times[i].t0, t1: times[i].t1, rampIn: rIn, rampOut: rOut, strength: 1, targets: segs[i].vowel, label: segs[i].ipa });
  });
  segs.forEach((s, i) => {
    const { t0, t1 } = times[i];
    const dur = t1 - t0;
    planned.push({ ipa: s.ipa, t0, t1, kind: s.vowel ? "vowel" : s.def?.manner ?? "?", ...s.vowel ? { stress: s.stress ?? 0 } : {} });
    const def = s.def;
    if (!def) return;
    const prevVowel = i > 0 && !!segs[i - 1].vowel;
    const nextVowel = i < segs.length - 1 && !!segs[i + 1].vowel;
    const prevSeg = i > 0 ? segs[i - 1] : null;
    const addOral = (tg, a, b, speed, label) => gestures.push(...oralGestures(def, tg, a, b, speed, label));
    switch (def.manner) {
      case "stop":
      case "nasal":
        addOral(def.targets, t0, t1, 1.55, def.ipa);
        break;
      case "tap":
        addOral(def.targets, t0, t1, 2.8, def.ipa);
        break;
      case "trill": {
        const n = Math.max(2, Math.round(dur * 26));
        for (let k = 0; k < n; k++) {
          const a = t0 + k / n * dur;
          addOral(def.targets, a, a + 0.35 / 26, 3.2, def.ipa);
        }
        break;
      }
      case "affricate": {
        const split = t0 + dur * 0.55;
        addOral(def.targets, t0, split, 2, def.ipa);
        const rel = def.release ? phoneme(def.release, body) : void 0;
        if (rel) addOral(rel.targets, split + 8e-3, t1, 1.4, def.ipa);
        break;
      }
      case "fricative":
      case "approximant":
      case "lateral":
        addOral(def.targets, t0, t1, 1.3, def.ipa);
        break;
      case "glottal":
        break;
    }
    if (def.nasal) gestures.push({ t0: t0 - 0.02, t1: t1 - 0.02, rampIn: 0.05, rampOut: 0.03, strength: 4, targets: { velum: 0.45 }, label: "velum" });
    const k2 = 1;
    if (def.glottal === "open") gestures.push({ t0: t0 - 0.01, t1, rampIn: 0.03, rampOut: 0.035, strength: 5, targets: { abduction: 0.33 * k2 }, label: "h" });
    else if (def.glottal === "breathy") gestures.push({ t0, t1, rampIn: 0.03, rampOut: 0.03, strength: 5, targets: { abduction: 0.1 * k2 }, label: "\u0266" });
    else if (def.glottal === "stop") gestures.push({ t0, t1, rampIn: 0.012, rampOut: 0.015, strength: 8, targets: { closure: 1 }, label: "\u0294" });
    else if (def.voicing === "voiceless") {
      if (def.manner === "stop" || def.manner === "affricate") {
        const aspirated = nextVowel && !(prevSeg && prevSeg.ipa === "s");
        const vot = aspirated ? 0.05 / rate : 0.012;
        gestures.push({ t0: t0 + 0.25 * dur, t1: t1 + vot * 0.4, rampIn: 0.035, rampOut: aspirated ? 0.045 : 0.02, strength: 6, targets: { abduction: aspirated ? 0.36 : 0.22 }, label: "aspiration" });
      } else {
        gestures.push({ t0: t0 - 0.015, t1: t1 + 5e-3, rampIn: 0.03, rampOut: 0.03, strength: 6, targets: { abduction: 0.3 }, label: "voiceless" });
      }
    } else if (def.manner === "fricative") {
      gestures.push({ t0, t1, rampIn: 0.03, rampOut: 0.03, strength: 3, targets: { abduction: 0.035 }, label: "voiced frication" });
    }
    void prevVowel;
  });
  gestures.push({ t0: o.t0 + 0.04, t1: end, rampIn: 0.04, rampOut: o.openEnd ? 0.07 : 0.05, strength: 1, targets: { breath: 1 }, label: "breath" });
  if (!o.openEnd) {
    const last = segs[segs.length - 1];
    const sonorant = !!last?.vowel || ["nasal", "approximant", "lateral", "tap", "trill"].includes(last?.def?.manner ?? "");
    const at = end + (sonorant ? 0.045 : 0.015);
    gestures.push({ t0: at, t1: end + 0.1, rampIn: 0.03, rampOut: 0.06, strength: 6, targets: { abduction: 0.22 }, label: EXHALE_LABEL });
  }
  const f0 = o.f0 ?? 110;
  const accent = o.accent ?? 0.14;
  const total2 = Math.max(0.2, end - o.t0);
  let nuclear = -1;
  for (const i of vIdx) if (segs[i].stress === 1 && !segs[i].glideFrom) nuclear = i;
  vIdx.forEach((i, n) => {
    const s = segs[i];
    const { t0, t1 } = times[i];
    const hold = n < vIdx.length - 1 ? Math.max(t1, times[vIdx[n + 1]].t0 - 0.03) : t1;
    let target;
    if (s.f0) target = s.f0;
    else {
      const prog = (t0 - o.t0) / total2;
      const decl = 1 - 0.1 * prog;
      const acc = s.stress === 1 ? 1 + (i === nuclear ? accent * 1.8 : accent) : s.stress === 2 ? 1 + accent * 0.5 : 1;
      target = f0 * decl * acc;
      const last = n === vIdx.length - 1;
      if (last && o.intonation === "question") target = f0 * 1.35;
      if (last && (o.intonation ?? "statement") === "statement") {
        if (i === nuclear && t1 - t0 > 0.08) {
          gestures.push({ t0, t1: t0 + 0.35 * (t1 - t0), rampIn: 0.05, rampOut: 0.05, strength: 1, targets: { f0: target }, label: "pitch" });
          gestures.push({ t0: t0 + 0.55 * (t1 - t0), t1, rampIn: 0.06, rampOut: 0.06, strength: 1, targets: { f0: f0 * 0.82 }, label: "pitch" });
          return;
        }
        target = f0 * 0.82;
      }
    }
    gestures.push({ t0, t1: s.f0 ? t1 : hold, rampIn: 0.06, rampOut: 0.06, strength: s.f0 ? 6 : 1, targets: { f0: target }, label: "pitch" });
  });
  return { gestures, segments: planned, end };
}
function oralGestures(def, tg, a, b, speed, label) {
  const out = [];
  const dom = {};
  const sec = {};
  for (const [k, v2] of Object.entries(tg)) (def.dominant.includes(k) ? dom : sec)[k] = v2;
  const bodyOnly = def.dominant.every((k) => k === "tbX" || k === "tbY" || k === "root");
  const sp = bodyOnly ? 1 + (speed - 1) * 0.35 : speed;
  const closing = def.manner === "stop" || def.manner === "nasal" || def.manner === "affricate";
  const lipsOnly = def.dominant.every((k) => k === "lipAp" || k === "labiodental");
  const lead = closing ? bodyOnly ? 0.034 : lipsOnly ? 0.019 : 0.02 : 0;
  const early = closing ? bodyOnly ? 0.024 : lipsOnly ? 0.022 : 0.031 : 8e-3;
  if (Object.keys(dom).length) out.push({ t0: a - early, t1: Math.max(a + 0.01, b - lead), rampIn: 0.03, rampOut: bodyOnly ? 0.03 : 0.018, strength: 40, targets: dom, speed: sp, releaseHold: 0.045, label });
  const alveolar = def.place === "alveolar" && tg.tbX === void 0 && ["stop", "nasal", "fricative", "affricate", "tap"].includes(def.manner);
  if (alveolar) out.push({ t0: a, t1: b, rampIn: 0.05, rampOut: 0.05, strength: 1.2, targets: { tbX: 3.2, tbY: 7.4 }, label });
  if (Object.keys(sec).length) {
    const place = bodyOnly && sec.tbX !== void 0 ? { tbX: sec.tbX } : null;
    if (place) delete sec.tbX;
    if (Object.keys(sec).length) out.push({ t0: a, t1: b, rampIn: 0.05, rampOut: 0.05, strength: 2.2, targets: sec, label });
    if (place) out.push({ t0: a, t1: b, rampIn: 0.05, rampOut: 0.05, strength: 0.25, targets: place, label });
  }
  return out;
}

// chimera-source/src/engine/phonetics/sing.ts
var midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
var cdur = (ipa, body, k = 0.8) => (phoneme(ipa, body)?.dur ?? 0.07) * k;
var consonants = (segs, body, k = 0.8) => segs.map((c2) => ({ ipa: c2.ipa, dur: cdur(c2.ipa, body, k) }));
var total = (segs) => segs.reduce((s, c2) => s + (c2.dur ?? 0), 0);
var vibratoGesture = (t0, t1, depth, tag) => ({ t0: t0 + 0.22, t1, rampIn: 0.3, rampOut: 0.06, strength: 4, targets: { vibrato: depth }, label: "vibrato", tag });
function planSong(notes, o) {
  const beat = 60 / o.bpm;
  const gestures = [];
  const segments = [];
  const times = [];
  let t = o.t0;
  for (const n of notes) {
    times.push(t);
    t += n.beats * beat;
  }
  let end = t;
  let i = 0;
  while (i < notes.length) {
    let j = i;
    while (j < notes.length - 1 && !notes[j].syl.phraseEnd) j++;
    const segs = [];
    const vowelSpans = [];
    const onsetOf = (k) => notes[k].syl.melisma ? [] : consonants(notes[k].syl.onset, o.body);
    for (let k = i; k <= j; k++) {
      const n = notes[k];
      const hz = midiToHz(n.midi);
      const nextMelisma = k < j && notes[k + 1].syl.melisma;
      const coda = nextMelisma ? [] : consonants(lastOfChain(notes, k).coda, o.body);
      const onset = onsetOf(k);
      const noteEnd = k < j ? times[k + 1] - total(onsetOf(k + 1)) : times[j] + notes[j].beats * beat - Math.min(0.12, 0.3 * notes[j].beats * beat);
      const vdur = Math.max(0.05, noteEnd - times[k] - total(coda));
      segs.push(...onset);
      const parts = diphthongParts(n.syl.nucleus.ipa);
      if (parts && !nextMelisma) {
        segs.push({ ipa: parts[0], dur: vdur * 0.8, f0: hz, stress: 1 }, { ipa: parts[1], dur: vdur * 0.2, f0: hz, stress: 1 });
      } else segs.push({ ipa: parts ? parts[0] : n.syl.nucleus.ipa, dur: vdur, f0: hz, stress: 1 });
      segs.push(...coda);
      vowelSpans.push([times[k], times[k] + vdur]);
    }
    if (segs.length) {
      const plan = planUtterance(segs, { body: o.body, t0: times[i] - total(onsetOf(i)) - 0.06, f0: midiToHz(notes[i].midi), intonation: "flat" });
      gestures.push(...plan.gestures);
      segments.push(...plan.segments);
      for (const [a, b] of vowelSpans) if (b - a > 0.3) gestures.push(vibratoGesture(a, b, o.vibrato));
      end = Math.max(end, plan.end);
    }
    i = j + 1;
  }
  return { gestures, segments, end };
}
function lastOfChain(notes, k) {
  let b = k;
  while (b > 0 && notes[b].syl.melisma) b--;
  return notes[b].syl;
}

// chimera-source/src/engine/phonetics/english.ts
var VOWELS = /* @__PURE__ */ new Set(["\u0251", "\xE6", "\u028C", "\u0259", "\u0254", "a\u028A", "a\u026A", "\u025B", "\u025D", "\u025A", "e\u026A", "\u026A", "i", "o\u028A", "\u0254\u026A", "\u028A", "u"]);
var FUNCTION_WORDS = new Set("a an the of to in on at by for from with as and or but nor so if is am are was were be been do does did has have had will would can could should shall may might must it its i you he she we they me him her us them my your his our their this that than then there not no".split(" "));
var RULES = [
  ["", "tion", "", "\u0283 \u0259 n"],
  ["", "sion", "", "\u0292 \u0259 n"],
  ["", "ture", "", "t\u0283 \u025A"],
  ["", "ough", "#", "o\u028A"],
  ["", "augh", "", "\u0254"],
  ["", "igh", "", "a\u026A"],
  ["", "eigh", "", "e\u026A"],
  ["", "tch", "", "t\u0283"],
  ["", "dge", "", "d\u0292"],
  ["", "sch", "", "s k"],
  ["", "ch", "", "t\u0283"],
  ["", "sh", "", "\u0283"],
  ["", "th", "", "\u03B8"],
  ["", "ph", "", "f"],
  ["", "wh", "", "w"],
  ["", "ck", "", "k"],
  ["", "ng", "#", "\u014B"],
  ["", "ng", "", "\u014B g"],
  ["", "qu", "", "k w"],
  ["#", "kn", "", "n"],
  ["#", "wr", "", "\u0279"],
  ["", "gh", "", ""],
  ["", "ee", "", "i"],
  ["", "ea", "", "i"],
  ["", "oo", "", "u"],
  ["", "ou", "", "a\u028A"],
  ["", "ow", "#", "o\u028A"],
  ["", "ow", "", "a\u028A"],
  ["", "oi", "", "\u0254\u026A"],
  ["", "oy", "", "\u0254\u026A"],
  ["", "ai", "", "e\u026A"],
  ["", "ay", "", "e\u026A"],
  ["", "au", "", "\u0254"],
  ["", "aw", "", "\u0254"],
  ["", "ie", "#", "a\u026A"],
  ["", "ie", "", "i"],
  ["", "ei", "", "e\u026A"],
  ["", "ey", "#", "i"],
  ["", "oa", "", "o\u028A"],
  ["", "ue", "#", "u"],
  ["", "er", "#", "\u025A"],
  ["", "er", "C", "\u025D"],
  ["", "ir", "", "\u025D"],
  ["", "ur", "", "\u025D"],
  ["", "or", "", "\u0254 \u0279"],
  ["", "ar", "", "\u0251 \u0279"],
  ["", "le", "#", "\u0259 \u026B"],
  ["", "ed", "#", "d"],
  ["", "es", "#", "z"],
  ["C", "s", "#", "s"],
  ["V", "s", "#", "z"],
  ["", "y", "#", "i"],
  ["#", "y", "", "j"],
  ["C", "y", "", "a\u026A"],
  ["", "e", "#", ""],
  ["", "a", "CV", "e\u026A"],
  ["", "a", "", "\xE6"],
  ["", "e", "", "\u025B"],
  ["", "i", "CV", "a\u026A"],
  ["", "i", "", "\u026A"],
  ["", "o", "CV", "o\u028A"],
  ["", "o", "", "\u0251"],
  ["", "u", "CV", "u"],
  ["", "u", "", "\u028C"],
  ["", "y", "", "\u026A"],
  ["", "c", "e", "s"],
  ["", "c", "i", "s"],
  ["", "c", "y", "s"],
  ["", "c", "", "k"],
  ["", "g", "e", "d\u0292"],
  ["", "g", "i", "d\u0292"],
  ["", "g", "", "g"],
  ["", "x", "", "k s"],
  ["", "j", "", "d\u0292"],
  ["", "q", "", "k"],
  ["", "b", "", "b"],
  ["", "d", "", "d"],
  ["", "f", "", "f"],
  ["", "h", "", "h"],
  ["", "k", "", "k"],
  ["", "l", "", "l"],
  ["", "m", "", "m"],
  ["", "n", "", "n"],
  ["", "p", "", "p"],
  ["", "r", "", "\u0279"],
  ["", "s", "", "s"],
  ["", "t", "", "t"],
  ["", "v", "", "v"],
  ["", "w", "", "w"],
  ["", "z", "", "z"]
];
var isV = (ch) => !!ch && "aeiouy".includes(ch);
function matchCtx(word, i, ctx, dir) {
  if (!ctx) return true;
  let pos = i;
  for (let k = 0; k < ctx.length; k++) {
    const c2 = dir === 1 ? ctx[k] : ctx[ctx.length - 1 - k];
    const ch = word[pos];
    if (c2 === "#") {
      if (ch !== void 0) return false;
    } else if (c2 === "V") {
      if (!isV(ch)) return false;
    } else if (c2 === "C") {
      if (!ch || isV(ch)) return false;
    } else if (ch !== c2) return false;
    pos += dir;
  }
  return true;
}
function letterToSound(word) {
  const phones = [];
  let i = 0;
  while (i < word.length) {
    let done = false;
    for (const [pre, g, post, ph] of RULES) {
      if (!word.startsWith(g, i)) continue;
      if (!matchCtx(word, i - 1, pre, -1)) continue;
      if (!matchCtx(word, i + g.length, post, 1)) continue;
      if (ph) phones.push(...ph.split(" "));
      i += g.length;
      done = true;
      break;
    }
    if (!done) i++;
  }
  let stressed = false;
  return phones.map((ipa) => {
    const v2 = VOWELS.has(ipa);
    const seg = { ipa, stress: v2 && !stressed ? 1 : 0 };
    if (v2) stressed = true;
    return seg;
  });
}

// chimera-source/src/engine/phonetics/syllables.ts
var ONSETS = /* @__PURE__ */ new Set([
  "p",
  "b",
  "t",
  "d",
  "k",
  "g",
  "f",
  "v",
  "\u03B8",
  "\xF0",
  "s",
  "z",
  "\u0283",
  "\u0292",
  "h",
  "m",
  "n",
  "l",
  "\u0279",
  "w",
  "j",
  "t\u0283",
  "d\u0292",
  "pl",
  "bl",
  "kl",
  "gl",
  "fl",
  "sl",
  "p\u0279",
  "b\u0279",
  "t\u0279",
  "d\u0279",
  "k\u0279",
  "g\u0279",
  "f\u0279",
  "\u03B8\u0279",
  "\u0283\u0279",
  "sp",
  "st",
  "sk",
  "sm",
  "sn",
  "sw",
  "sf",
  "tw",
  "kw",
  "dw",
  "gw",
  "\u03B8w",
  "pj",
  "bj",
  "kj",
  "gj",
  "mj",
  "nj",
  "fj",
  "vj",
  "hj",
  "lj",
  "spl",
  "sp\u0279",
  "st\u0279",
  "sk\u0279",
  "skw",
  "skj",
  "spj"
]);
function syllabifySegments(segs) {
  const vi = segs.map((s, i) => isVowel(s.ipa) ? i : -1).filter((i) => i >= 0);
  if (!vi.length) return [];
  const out = [];
  let start = 0;
  vi.forEach((v2, n) => {
    const next = vi[n + 1];
    let end = segs.length;
    if (next !== void 0) {
      const between = segs.slice(v2 + 1, next);
      let k = 0;
      for (let len = Math.min(3, between.length); len >= 1; len--) {
        if (ONSETS.has(between.slice(between.length - len).map((s) => s.ipa).join(""))) {
          k = len;
          break;
        }
      }
      end = next - k;
    }
    out.push({ onset: segs.slice(start, v2), nucleus: segs[v2], coda: segs.slice(v2 + 1, end) });
    start = end;
  });
  return out;
}

// chimera-source/browser.mts
var import_Midi = __toESM(require_Midi(), 1);
var import_midi_file = __toESM(require_midi_file(), 1);
var export_Midi = import_Midi.Midi;
var export_parseMidi = import_midi_file.parseMidi;
export {
  BODY_FEMALE,
  HumanVoice,
  export_Midi as Midi,
  letterToSound,
  midiToHz,
  export_parseMidi as parseMidi,
  planSong,
  syllabifySegments
};
