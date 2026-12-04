#include <algorithm>
#include <cassert>
#include <cstdint>
#include <iostream>
#include <string>
#include "../controller-patch.ino"

void reset(uint8_t inserted = 0) {
  fakeNow = 0;
  advanceOnRead = 0;
  std::fill(std::begin(inputValues), std::end(inputValues), HIGH);
  std::fill(std::begin(outputValues), std::end(outputValues), LOW);
  std::fill(std::begin(pinModes), std::end(pinModes), 0);
  Serial.output.clear(); Serial.input.clear(); Serial.baud = 0;
  for (uint8_t i = 0; i < NODE_COUNT; ++i) if (inserted & (1U << i)) inputValues[JACK_PINS[i]] = LOW;
  setup();
}
void command(const std::string &value) {
  for (const auto c : value) Serial.input.push_back(c);
  while (Serial.available()) loop();
}

int main() {
  reset(4);
  assert(Serial.output == "READY PATCH 1\nSTATE 4\n");
  assert(Serial.baud == 115200);
  for (const auto p : JACK_PINS) assert(pinModes[p] == INPUT_PULLUP);
  for (const auto p : LED_PINS) assert(pinModes[p] == OUTPUT && outputValues[p] == LOW);
  Serial.output.clear();
  loop(); fakeNow = 100; loop();
  assert(Serial.output.empty()); // A boot-time inserted plug is only baseline state.

  reset(); Serial.output.clear();
  inputValues[JACK_PINS[0]] = LOW; fakeNow = 100; loop();
  fakeNow = 120; inputValues[JACK_PINS[0]] = HIGH; loop();
  fakeNow = 130; inputValues[JACK_PINS[0]] = LOW; loop();
  fakeNow = 164; loop(); assert(Serial.output.empty());
  fakeNow = 165; loop(); assert(Serial.output == "JACK 0 IN\n");
  fakeNow = 800; loop(); assert(Serial.output == "JACK 0 IN\n");
  inputValues[JACK_PINS[0]] = HIGH; fakeNow = 810; loop();
  fakeNow = 845; loop(); assert(Serial.output == "JACK 0 IN\nJACK 0 OUT\n");
  inputValues[JACK_PINS[0]] = LOW; fakeNow = 850; loop();
  fakeNow = 885; loop(); assert(Serial.output == "JACK 0 IN\nJACK 0 OUT\nJACK 0 IN\n");
  Serial.output.clear(); command("Q\r\n"); assert(Serial.output == "STATE 1\n");

  reset();
  command("T 63\n");
  for (const auto p : LED_PINS) assert(outputValues[p] == HIGH);
  fakeNow = 3000; loop(); assert(lightMask == 63);
  fakeNow = 3001; loop(); assert(lightMask == 0);
  for (const auto p : LED_PINS) assert(outputValues[p] == LOW);
  const auto timeoutOutput = Serial.output;
  fakeNow = 4000; loop(); assert(Serial.output == timeoutOutput);
  command("M 2\n"); assert(lightMask == 2 && heartbeatArmed);
  fakeNow = 4200; loop(); assert(outputValues[LED_PINS[1]] == HIGH);
  fakeNow = 4500; loop(); assert(outputValues[LED_PINS[1]] == LOW);
  command("M 2\n"); fakeNow = 7001; command("Q\n");
  assert(lightMask == 2); // State query does not renew the heartbeat.
  fakeNow = 7501; loop(); assert(lightMask == 0);

  reset(); command("T 1\n"); fakeNow = 1000;
  for (const auto invalid : {"M 64\n", "M -1\n", "M +1\n", "M 1bad\n", "M \n", "M  1\n", "M 1 \n", "M 99999999999999999999999\n"}) command(invalid);
  assert(lightMask == 1 && lastCommandAt == 0);
  command(std::string("M 2") + std::string(1, '\0') + "oops\n"); assert(lightMask == 1);
  fakeNow = 3001; loop(); assert(lightMask == 0); // Malformed traffic did not mask disconnect.
  command(std::string(100, 'X') + "\nT 4\n");
  assert(lightMask == 4 && outputValues[LED_PINS[2]] == HIGH);
  command("OFF\n");
  for (const auto p : LED_PINS) assert(outputValues[p] == LOW);
  assert(!heartbeatArmed);

  reset(); advanceOnRead = 1;
  command("M 2\n");
  assert(lightMask == 2 && heartbeatArmed); // Command processing can cross timer ticks.

  reset();
  fakeNow = 0xfffffff0U; command("T 1\n");
  fakeNow = 0x00000020U; loop(); assert(lightMask == 1);
  fakeNow = 0x00000c00U; loop(); assert(lightMask == 0); // 32-bit millis rollover.
  inputValues[JACK_PINS[5]] = LOW; fakeNow = 0xfffffff0U; loop();
  fakeNow = 0x00000014U; loop(); assert(occupancyMask() == 32);

  reset(); Serial.output.clear();
  for (uint8_t i = 0; i < NODE_COUNT; ++i) inputValues[JACK_PINS[i]] = LOW;
  fakeNow = 1; loop(); fakeNow = 36; loop();
  assert(occupancyMask() == 63);
  assert(Serial.output == "JACK 0 IN\nJACK 1 IN\nJACK 2 IN\nJACK 3 IN\nJACK 4 IN\nJACK 5 IN\n");
  std::cout << "Passed: startup occupancy, six pull-ups/outputs, insertion and unplug debounce, held suppression, state query, six lamps, blink, heartbeat timeout/recovery, malformed/control/overflow input, serial recovery, simultaneous jacks, and 32-bit timer rollover.\n";
}
