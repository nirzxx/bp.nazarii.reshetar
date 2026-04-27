# 🚀 Швидка установка ADB (2 хвилини)

## Якщо у тебе нема ADB

ADB - це простий інструмент для спілкування з Android телефоном.

### Найшвидший спосіб (Рекомендую)

1. Скачай звідси (15 MB):
   https://dl.google.com/android/repository/platform-tools-latest-windows.zip

2. Розпакуй в зручне місце, наприклад:
   ```
   C:\android-tools\
   ```

3. Готово! Тепер можеш запускати команди.

### Перевір що все роботи

Відкрий PowerShell та напиши:
```powershell
cd C:\android-tools\platform-tools
.\adb version
```

Повинно виивести щось типу:
```
Android Debug Bridge version 1.0.41
```

## Потім запусти логи

Як ADB встановлено:

```powershell
cd C:\android-tools\platform-tools

# Переконайся що телефон підключен
.\adb devices

# Запусти монітор
.\adb logcat -c
.\adb logcat | findstr "QuizPlayer"
```

На телефоні відкрий квіз → скопіюй логи з PowerShell → пришли мені.

---

## Альтернатива без ADB (Якщо лінь)

Встанови на телефон **Logcat Reader** з Play Store (безкоштунно):
1. Play Store → пошук "Logcat Reader"
2. Установи
3. Відкрий → Start Recording
4. Відкрий наше приложення и квіз
5. Скопіюй логи з додатку

---

**Потім пиши що видишь в логах! 🎯**
