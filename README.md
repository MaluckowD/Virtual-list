# Virtual Grid

Монорепозиторий с React-библиотекой двумерной виртуализации и отдельным Next.js-демо.

```text
packages/react-virtual-grid/
  src/                  исходный код библиотеки
  dist/                 JavaScript и декларации типов, генерируются сборкой
  README.md             документация публичного API
  LICENSE               MIT
apps/demo/
  app/                  маршруты Next.js
  examples/             интерактивный пример
  public/               статические файлы
```

## Разработка

```bash
npm ci
npm run dev
```

`npm ci` автоматически собирает библиотеку. `npm run dev` повторяет её сборку и запускает демо на http://localhost:3000. Демо импортирует пакет `@virtual-list/react-virtual-grid` через npm workspaces, без алиаса на исходники.

При изменении библиотеки запустите во втором терминале:

```bash
npm run dev:lib
```

Эта команда пересобирает `dist` при изменении исходников; запущенное демо подхватывает изменения.

| Команда             | Назначение                                               |
| ------------------- | -------------------------------------------------------- |
| `npm run build:lib` | Собрать JavaScript и типы библиотеки                     |
| `npm run build`     | Собрать библиотеку и production-демо                     |
| `npm start`         | Запустить собранное демо                                 |
| `npm run types`     | Проверить библиотеку и демо                              |
| `npm run lint`      | Проверить исходники ESLint                               |
| `npm run pack:lib`  | Собрать устанавливаемый архив пакета в корне репозитория |

## Установка в другой проект

```bash
npm run pack:lib

npm install /path/to/virtual-list-react-virtual-grid-0.1.0.tgz
```

```tsx
import { useDynamicSizeGrid } from '@virtual-list/react-virtual-grid'
```

API и полный минимальный пример описаны в [документации пакета](packages/react-virtual-grid/README.md).

## Публикация

Пакет подготовлен для публикации, но в npm не опубликован. Имя `@virtual-list/react-virtual-grid` — рабочее: перед публикацией проверьте доступ к scope или замените имя в обоих workspace-пакетах, импортах демо и корневых командах, затем выполните `npm install` для обновления lock-файла.

Перед выпуском выполните `npm run lint`, `npm run types`, `npm run build` и `npm run pack:lib`; проверьте установку архива в целевом приложении. Публикация — отдельное действие через npm-аккаунт с правами на выбранное имя.

Лицензия библиотеки — MIT. Пакет поставляется в ESM-формате и поддерживает React 19. Next.js и Faker относятся только к демо.
