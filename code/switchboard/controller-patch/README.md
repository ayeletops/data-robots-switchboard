# Physical headset-jack controller

4 December 2026 · Hardware preparation for the final installation

This sketch supports the actual earphones plugging into audio jacks on the board. It is separate from the older button-based `controller/controller.ino`, which remains unchanged. The current presentation prototype is the touchscreen experience in `code/switchboard-touch/`.

The sketch reports six jacks entering and leaving an inserted state, and drives six ordinary indicator LEDs. The laptop owns news items, text-to-speech, audio playback, deadlines, and the complete interaction log. It must interpret a jack insertion as selecting the item currently associated with that socket, and an unplug as interrupting that item's playback. Arduino does not generate or switch the headphone audio.

## Connector requirement before wiring or ordering

Use a headset socket with an **electrically separate mechanical insertion-detect switch** whose contact closes when the matching plug is fully inserted. The detection contacts must be isolated from audio tip, ring, and sleeve. A separate mechanically actuated microswitch can fulfill the same requirement if the enclosure is designed for it.

Many products described as “switched audio jacks” instead have normally closed contacts connected to the audio tip or ring. Those are **not** automatically compatible with this input circuit. Verify the exact part's contact drawing and continuity with a meter before connecting it. This project has not selected a jack product, and no particular socket's isolation/contact arrangement is claimed to be verified.

Confirm whether the earphones use 3.5 mm or 6.35 mm, TRS stereo or another pin arrangement, then choose matching sockets and any adapter. “PL” alone does not establish the required diameter or contact arrangement. Select the actual mounting hardware before drilling the final panel.

## One-jack electrical bench test

This pin map targets the classic **5 V Uno R3**. Confirm the actual board before wiring.

| Socket index | Insertion input | Ordinary LED output |
| --- | --- | --- |
| 0 | D2 | D8 |
| 1 | D3 | D9 |
| 2 | D4 | D10 |
| 3 | D5 | D11 |
| 4 | D6 | D12 |
| 5 | D7 | A0, used as a digital output |

For each independent insertion switch: one contact to its input pin, the other to Arduino GND. `INPUT_PULLUP` makes open read HIGH and inserted/closed read LOW. No external pull-up is required for this short bench circuit. Start with one switch or a temporary plain button to test the detection logic before connecting a real jack.

For each ordinary low-current LED: output → 470 Ω series resistor → LED anode; LED cathode → Arduino GND. Use one resistor per LED. D0/D1 remain free for USB serial communication. Disconnect USB while changing wiring. Do not connect headphone audio contacts, legacy telephone ringing circuits, or higher-power lamps to GPIO.

The 35 ms debounce is a starting value for the selected switch, not a tested specification for an unspecified jack. Verify it using real insertion and removal gestures, including partial insertion and slow movement.

## Actual audio path: practical single-headset proposal

The physical interaction can use the actual headset audio connection. A proposed simple topology for **one headset** is:

```text
Laptop / USB audio adapter headphone output
      left  ── common left audio bus ── tip of each matching stereo jack
      right ── common right audio bus ─ ring of each matching stereo jack
      return ─ common audio return ─── sleeve of each matching stereo jack

Each jack's separate detect switch ─── its Arduino input and Arduino GND
Arduino USB serial ────────────────── laptop controller
```

All sockets carry the one audio stream; the detected insertion tells the laptop which item's narration to play. This is a proposed topology, not a completed audio circuit or verified wiring diagram for a particular connector. The laptop must stop the previous item when the headset is unplugged or moved. There is no simulated dummy plug in this proposal.

Before fabricating the audio wiring, check the chosen headphone output or amplifier's specifications, headset load, cable length, matching connector pinout, plug-in short/transient behavior, and protection requirements. Plugging a TRS connector can temporarily bridge contacts; a mono plug can short a stereo channel. Software muting reduces audible switching noise but does not establish electrical short-circuit protection. Do not join the left and right outputs together. Do not repurpose the headphone sleeve as an Arduino detection conductor, and do not intentionally tie audio contacts into the detection wiring.

The common bus is only a candidate for a single participant and one headset. Several connected headsets increase the load and would hear the same selected audio. The host should mute and flag unexpected multiple inserted jacks. Multiple simultaneous listeners or electrically isolated per-socket audio need a headphone distribution amplifier or a designed switching circuit; they are not implemented by this sketch. No unverified protection-resistor values or amplifier part numbers are supplied here.

## USB protocol

115200 baud. ASCII lines terminated with LF; CRLF is accepted. Indices are zero based. Bit 0 represents socket 0. Decimal masks range from 0 through 63.

| Direction | Line | Meaning |
| --- | --- | --- |
| Device → host | `READY PATCH 1` | Controller boot/reset; host should stop any old playback and resynchronize. |
| Device → host | `STATE 5` | Occupancy snapshot: sockets 0 and 2 inserted. Sent on boot and in response to `Q`. A snapshot is not a fresh insertion gesture. |
| Device → host | `JACK 2 IN` | Socket 2 has become stably inserted. |
| Device → host | `JACK 2 OUT` | Socket 2 has become stably unplugged. |
| Host → device | `M 5` | Blink ordinary LEDs 0 and 2. Repeat at least once a second as the lamp-control heartbeat. |
| Host → device | `T 5` | Hold ordinary LEDs 0 and 2 on for a bench test. Also requires the heartbeat. |
| Host → device | `OFF` | Clear lamps and disarm the lamp heartbeat. |
| Host → device | `Q` | Request the current occupancy snapshot. Does not renew lamp heartbeat. |
| Device → host | `OK` | Accepted `M`, `T`, or `OFF`. |
| Device → host | `ERR` | Invalid, unsupported, control-character, or overlong input line. Does not renew heartbeat. |
| Device → host | `LINK LOST` | More than 3 seconds without a valid `M`/`T`: all lamps were cleared. Emitted once until a valid heartbeat resumes. |

Both steady test lamps and blinking operation lamps time out. Empty lines do nothing. A held-in plug generates no repeat IN event. All six inputs continue to be detected when the lamp-control link times out. Serial parsing is bounded per loop so a command flood does not indefinitely starve switch detection. Time arithmetic handles the 32-bit `millis()` rollover.

The host should monitor acknowledgments and serial-port closure. The Uno can clear its own lamps on a stalled host link, but cannot stop the laptop's sound if the laptop itself stops processing events. Do not claim that lamp timeout guarantees audio shutdown. On host reconnect, display `STATE` as a baseline and require a new plug gesture before selecting a new item. Send `OFF` on normal shutdown when possible.

## Color, pattern, and socket-count adaptation

The current screen prototype has twelve sockets; this sketch is a **six-socket bench controller** using the prior Uno pin map. The host must be configured for six before connecting it to this sketch. A twelve-jack board requires a new input/output allocation or an I/O expansion board; changing only the constant is insufficient.

The final concept uses category-colored lamps. These six directly driven single-color outputs cannot reproduce arbitrary category colors. Select RGB indicators plus an appropriate LED driver/power arrangement, or addressable light modules with their required supply and control circuitry, then extend the lamp protocol to carry per-socket color/pattern data. Current and supply requirements depend on the selected lamps and driver. This sketch's `M` command carries only on/off occupancy and a shared 300 ms blink; it does not claim to implement independent category patterns, smooth pulsing, or RGB control.

The physical input adapter should translate `JACK i IN` and `JACK i OUT` into the same application actions as touching a socket and disconnecting on screen. The digital session model can therefore remain the source of item availability and log rules. A serial host adapter is still required; this firmware alone does not connect a TV browser to the board. The proposed laptop remains the audio and USB host.

## Upload and validation

Open `controller-patch.ino` in Arduino IDE, select the actual board and USB port, and upload. For the classic Uno R3, use the Arduino AVR Boards package and Arduino Uno selection. No third-party firmware libraries are required. Close Serial Monitor before a host program opens the same port.

With no device connected here, the sketch has been validated using mocked Arduino I/O and serial with a host C++17 compiler. From the project root:

```sh
mkdir -p work/switchboard-patch-check
c++ -std=c++17 -Wall -Wextra -pedantic -I code/switchboard/controller-patch/tests code/switchboard/controller-patch/tests/check.cpp -o work/switchboard-patch-check/check
work/switchboard-patch-check/check
```

The passing harness covers startup occupancy, all six pull-ups/outputs, bouncing insertion and removal, held suppression, reinsertion, simultaneous jacks, state queries, blink and steady modes, heartbeat timeout and recovery, malformed/control/overlong lines, recovery after line overflow, processing across a timer tick, and 32-bit timer rollover.

These are **host-side behavior checks**, not an Arduino-target compilation, upload, physical continuity check, or audio test. `arduino-cli` was unavailable during this task. The real Uno, chosen jacks, RGB circuit, serial host adapter, headphones/audio source, and enclosure still need integration and a hardware trial. No parts have been selected or purchased by this task.

## Primary online documentation

- [Arduino input pull-up example](https://docs.arduino.cc/built-in-examples/digital/InputPullupSerial/)
- [Arduino debounce example](https://docs.arduino.cc/built-in-examples/digital/Debounce/)
- [Official Uno R3 pinout](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf)

These references were checked online; the linked documentation is not a complete offline project backup. The audio-bus topology, response protocol, pin allocation, and future RGB architecture above are assistant engineering proposals pending component selection and hardware verification.
