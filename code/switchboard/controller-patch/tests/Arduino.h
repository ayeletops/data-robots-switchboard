#pragma once
#include <cstdint>
#include <deque>
#include <string>

using uint8_t = std::uint8_t;
constexpr int LOW = 0, HIGH = 1, INPUT_PULLUP = 2, OUTPUT = 3, A0 = 14;
inline std::uint32_t fakeNow = 0;
inline std::uint32_t advanceOnRead = 0;
inline int inputValues[20] = {};
inline int outputValues[20] = {};
inline int pinModes[20] = {};
inline unsigned long millis() { return fakeNow; }
inline void pinMode(int pin, int mode) { pinModes[pin] = mode; }
inline int digitalRead(int pin) { return inputValues[pin]; }
inline void digitalWrite(int pin, int value) { outputValues[pin] = value; }

struct MockSerial {
  std::string output;
  std::deque<char> input;
  int baud = 0;
  void begin(int value) { baud = value; }
  int available() const { return static_cast<int>(input.size()); }
  int read() { const char c = input.front(); input.pop_front(); fakeNow += advanceOnRead; return static_cast<unsigned char>(c); }
  void print(const char *value) { output += value; }
  void print(uint8_t value) { output += std::to_string(value); }
  void println(const char *value) { output += value; output += '\n'; }
  void println(uint8_t value) { output += std::to_string(value); output += '\n'; }
} inline Serial;
