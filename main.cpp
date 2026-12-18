#include <iostream>
#include <fstream>
#include <string>
#include <vector>
#include <limits>
#include <random>

struct ParolYozuv {
    std::string ilova;
    std::string login;
    std::string parol;
};

std::string xor_shifrlash(const std::string& matn, const std::string& kalit) {
    std::string natija = matn;
    for (size_t i = 0; i < matn.size(); ++i) {
        natija[i] = matn[i] ^ kalit[i % kalit.size()];
    }
    return natija;
}

std::string oddiy_hash(const std::string& s) {
    unsigned long h = 5381;
    for (unsigned char c : s) {
        h = ((h << 5) + h) + c;
    }
    return std::to_string(h);
}

std::string parol_yarat(size_t uzunlik = 14) {
    const std::string belgilar = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<size_t> dist(0, belgilar.size() - 1);
    std::string natija;
    for (size_t i = 0; i < uzunlik; ++i) natija += belgilar[dist(gen)];
    return natija;
}

void tozalash() {
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
}

int main() {
    const std::string fayl = "ombor.txt";
    std::string master, hash;
    std::vector<ParolYozuv> royxat;

    std::ifstream in(fayl);
    if (!in.good()) {
        std::cout << "Yangi Master parol yarating: ";
        std::getline(std::cin, master);
        hash = oddiy_hash(master);
    } else {
        std::getline(in, hash);
        std::cout << "Master parolni kiriting: ";
        std::getline(std::cin, master);
        if (oddiy_hash(master) != hash) {
            std::cout << "Noto'g'ri parol!\n";
            return 1;
        }
        std::string satr;
        while (std::getline(in, satr)) {
            if (satr.empty()) continue;
            std::string ochiq = xor_shifrlash(satr, master);
            size_t p1 = ochiq.find('|');
            size_t p2 = ochiq.find('|', p1 + 1);
            if (p1 != std::string::npos && p2 != std::string::npos) {
                royxat.push_back({ochiq.substr(0, p1), ochiq.substr(p1 + 1, p2 - p1 - 1), ochiq.substr(p2 + 1)});
            }
        }
    }
    in.close();

    while (true) {
        std::cout << "\n1. Parol qo'shish\n2. Ko'rish\n3. O'chirish\n0. Saqlash va chiqish\nTanlang: ";
        int t;
        if (!(std::cin >> t)) { std::cin.clear(); tozalash(); continue; }
        tozalash();

        if (t == 0) {
            std::ofstream out(fayl, std::ios::trunc);
            out << hash << "\n";
            for (const auto& y : royxat) {
                out << xor_shifrlash(y.ilova + "|" + y.login + "|" + y.parol, master) << "\n";
            }
            std::cout << "Saqlandi!\n";
            break;
        } else if (t == 1) {
            ParolYozuv y;
            std::cout << "Ilova: "; std::getline(std::cin, y.ilova);
            std::cout << "Login: "; std::getline(std::cin, y.login);
            std::cout << "Parol (bo'sh qolsa yaratiladi): "; std::getline(std::cin, y.parol);
            if (y.parol.empty()) {
                y.parol = parol_yarat();
                std::cout << "Yaratilgan parol: " << y.parol << "\n";
            }
            royxat.push_back(y);
        } else if (t == 2) {
            for (size_t i = 0; i < royxat.size(); ++i) {
                std::cout << i + 1 << ") " << royxat[i].ilova << " | " << royxat[i].login << " | " << royxat[i].parol << "\n";
            }
        } else if (t == 3) {
            size_t r;
            std::cout << "Raqam: "; std::cin >> r; tozalash();
            if (r >= 1 && r <= royxat.size()) royxat.erase(royxat.begin() + r - 1);
        }
    }
    return 0;
}
