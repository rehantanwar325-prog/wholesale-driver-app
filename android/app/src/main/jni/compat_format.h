#pragma once
#include <string>
#include <string_view>
#include <utility>

namespace std {
    template<typename T>
    inline std::string format(std::string_view fmt, T&& val) {
        std::string result(fmt);
        size_t pos = result.find("{}");
        if (pos != std::string::npos) {
            result.replace(pos, 2, std::to_string(std::forward<T>(val)));
        }
        return result;
    }
}
