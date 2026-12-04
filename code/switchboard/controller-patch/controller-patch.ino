// Six real headset jacks with mechanically isolated insertion-detect switches.
// Detection contact closes to Arduino GND only when the plug is inserted.
// Audio tip/ring/sleeve contacts MUST NOT connect to GPIO or these switches.
// Classic 5V Uno R3 pin map. See README.md before selecting socket hardware.
// 115200 baud, ASCII, LF or CRLF. Inputs debounced for 35 ms.
// Host: M <0..63> blinking mask; T <0..63> steady test mask; OFF; Q.
// Repeat M/T at least each second. All lamps clear after >3000 ms without M/T.
// Device: READY PATCH 1, STATE <inserted-mask>, JACK <0..5> IN/OUT, OK, ERR,
//         LINK LOST (once per expired lamp-control link).

#include <Arduino.h>
#include <stdint.h>
#include <string.h>

const uint8_t NODE_COUNT = 6;
const uint8_t JACK_PINS[NODE_COUNT] = {2, 3, 4, 5, 6, 7};
const uint8_t LED_PINS[NODE_COUNT] = {8, 9, 10, 11, 12, A0};
const uint32_t DEBOUNCE_MS = 35;
const uint32_t LINK_TIMEOUT_MS = 3000;
const uint8_t SERIAL_BUDGET = 64;

bool rawState[NODE_COUNT];
bool stableState[NODE_COUNT];
uint32_t changedAt[NODE_COUNT];
uint8_t lightMask = 0;
bool testMode = false;
bool heartbeatArmed = false;
uint32_t lastCommandAt = 0;
char line[24];
uint8_t lineLength = 0;
bool invalidLine = false;

uint8_t occupancyMask() {
  uint8_t mask = 0;
  for (uint8_t i = 0; i < NODE_COUNT; ++i) {
    if (stableState[i] == LOW) mask |= static_cast<uint8_t>(1U << i);
  }
  return mask;
}

void reportState() {
  Serial.print("STATE ");
  Serial.println(occupancyMask());
}

bool parseMask(const char *text, uint8_t &result) {
  if (!*text) return false;
  uint8_t value = 0;
  for (const char *p = text; *p; ++p) {
    if (*p < '0' || *p > '9') return false;
    const uint16_t next = static_cast<uint16_t>(value) * 10U + static_cast<uint8_t>(*p - '0');
    if (next > 63U) return false;
    value = static_cast<uint8_t>(next);
  }
  result = value;
  return true;
}

void handleCommand(const char *command) {
  if (strcmp(command, "Q") == 0) {
    reportState();
    return; // State queries must not conceal a stalled lamp-control program.
  }
  if (strcmp(command, "OFF") == 0) {
    lightMask = 0;
    testMode = false;
    heartbeatArmed = false;
    Serial.println("OK");
    return;
  }
  uint8_t mask;
  if ((command[0] == 'M' || command[0] == 'T') && command[1] == ' ' && parseMask(command + 2, mask)) {
    lightMask = mask;
    testMode = command[0] == 'T';
    lastCommandAt = static_cast<uint32_t>(millis());
    heartbeatArmed = true;
    Serial.println("OK");
    return;
  }
  Serial.println("ERR");
}

void setup() {
  lightMask = 0;
  testMode = false;
  heartbeatArmed = false;
  lineLength = 0;
  invalidLine = false;
  const uint32_t now = static_cast<uint32_t>(millis());
  lastCommandAt = now;
  for (uint8_t i = 0; i < NODE_COUNT; ++i) {
    pinMode(JACK_PINS[i], INPUT_PULLUP);
    pinMode(LED_PINS[i], OUTPUT);
    digitalWrite(LED_PINS[i], LOW);
    rawState[i] = stableState[i] = digitalRead(JACK_PINS[i]);
    changedAt[i] = now;
  }
  Serial.begin(115200);
  Serial.println("READY PATCH 1");
  reportState(); // Baseline only; not a fresh insertion event.
}

void loop() {
  uint8_t processed = 0;
  while (Serial.available() && processed++ < SERIAL_BUDGET) {
    const char value = static_cast<char>(Serial.read());
    if (value == '\n') {
      if (invalidLine) Serial.println("ERR");
      else if (lineLength) {
        line[lineLength] = '\0';
        handleCommand(line);
      }
      lineLength = 0;
      invalidLine = false;
    } else if (value != '\r' && !invalidLine) {
      if (static_cast<uint8_t>(value) < 32U || static_cast<uint8_t>(value) > 126U || lineLength >= sizeof(line) - 1U) invalidLine = true;
      else line[lineLength++] = value;
    }
  }

  // Serial processing can cross a millisecond boundary. Sample after commands
  // so a new heartbeat cannot appear to be in the future and wrap subtraction.
  const uint32_t now = static_cast<uint32_t>(millis());
  if (heartbeatArmed && static_cast<uint32_t>(now - lastCommandAt) > LINK_TIMEOUT_MS) {
    lightMask = 0;
    testMode = false;
    heartbeatArmed = false;
    Serial.println("LINK LOST");
  }
  const bool lightPhase = testMode || ((now / 300U) % 2U == 0U);

  for (uint8_t i = 0; i < NODE_COUNT; ++i) {
    const bool reading = digitalRead(JACK_PINS[i]);
    if (reading != rawState[i]) {
      rawState[i] = reading;
      changedAt[i] = now;
    }
    if (static_cast<uint32_t>(now - changedAt[i]) >= DEBOUNCE_MS && stableState[i] != rawState[i]) {
      stableState[i] = rawState[i];
      Serial.print("JACK ");
      Serial.print(i);
      Serial.println(stableState[i] == LOW ? " IN" : " OUT");
    }
    digitalWrite(LED_PINS[i], (lightPhase && (lightMask & (1U << i))) ? HIGH : LOW);
  }
}
