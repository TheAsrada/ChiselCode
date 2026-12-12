# Зимний вечер

[Разработка расширений](../../../docs/extensions/README.md) · [Сцены и цвета](../../../docs/extensions/themes.md#сцена-из-слоёв) · [Установка и доверие](../../../docs/extensions/package-management.md)

Пример стандартного пакета для текущих исходников ChiselCode с возможностью `themes.scene`. Фабрика загружает [одну тему](theme.json) из JSON. Верхний рисунок вписывается над логотипом, горы занимают свободную область под вводом, снег идёт по всей сцене. Хост рисует движение по времени. Пакету не нужны таймеры, доступ к терминалу или внешние зависимости.

Запустите из корня репозитория. Выберите новые имена для PNG и ZIP, если такие файлы уже существуют.

```bash
bun src/cli.ts extensions preview examples/extensions/winter/theme.json --id example.winter --width 130 --height 58 --at 1600 --png winter.png
bun src/cli.ts extensions pack examples/extensions/winter winter.zip
```

Импортируйте архив в **Настройки → Расширения**, проверьте содержимое и подтвердите доверие, если готовы запустить код. Включите пакет, затем выберите **Зимний вечер** по Ctrl+T. Для фона нужен режим «Плавные» и место для крупного логотипа.

Имена `moon`, `fir` и `roof` в `appearance.backdrop.objectColors` управляют луной, хвоей и крышей домика. Для личной палитры используйте [настройку цветов объектов](../../../docs/themes.md#цвета-объектов) с ключом `extension:example.winter:hearth`.

[Кадр 130×58](../../../docs/assets/winter/home.png) · [После изменения размера до 120×40](../../../docs/assets/winter/resized.png)
