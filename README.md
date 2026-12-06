# КТ 5. MongoDB и Mongoose

API каталога и отзывов. Товары и категории хранятся в PostgreSQL, где внешний ключ обеспечивает целостность связи. MongoDB хранит каждый отзыв одним документом с темой, оценкой, текстом и массивом тегов. Статистика по темам рассчитывается в MongoDB через агрегацию.

## Запуск

Нужны Node.js 24, PostgreSQL и MongoDB. Создайте пустую базу PostgreSQL `nest_kt5`, доступную вашему пользователю, и запустите MongoDB. В этой папке скопируйте `.env.example` в `.env` и укажите свои адреса в `DATABASE_URL` и `MONGODB_URI`.

```powershell
npm ci
npm run build
npm run migration:run
npm start
```

Swagger UI — `http://127.0.0.1:3305/api`. `GET /health` проверяет доступность обеих баз.

## Проверка

1. Создайте отзыв через `POST /reviews` с телом `{"topic":"delivery","rating":5,"comment":"Заказ доставили вовремя","tags":["упаковка"]}`. Сохраните `_id` из ответа.
2. Проверьте `GET /reviews`, `GET /reviews/:id` и `PATCH /reviews/:id` с телом `{"rating":4}`, подставляя `_id` вместо `:id`.
3. Проверьте `GET /reviews/stats?minRating=4`. Агрегация отбирает отзывы с заданной минимальной оценкой и возвращает количество отзывов и среднюю оценку по темам.
4. Отправьте `DELETE /reviews/:id`. После ответа `204` повторный `GET /reviews/:id` должен вернуть `404`.
