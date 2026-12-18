# 🚀 QAlify — Инженерный блог об автоматизации и тестировании ПО

[![Website](https://img.shields.io/badge/Website-qalify.ru-00f2fe?style=for-the-badge&logo=google-chrome&logoColor=white)](https://qalify.ru/)
[![QA Automation](https://img.shields.io/badge/QA-Automation%20%26%20Architecture-4facfe?style=for-the-badge&logo=python&logoColor=white)](https://qalify.ru/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

**QAlify** (доступен по адресу **[https://qalify.ru/](https://qalify.ru/)**) — это блог и практическая база знаний для QA-инженеров, специалистов по автоматизации тестирования (SDET) и архитектуре обеспечения качества.

---

## 📌 Ключевые разделы и материалы

### 🎓 Интерактивные курсы
* [**Тестирование данных и автоматизация ETL-процессов**](https://qalify.ru/#/course/data-etl-testing/01_intro_to_data_and_data_testing) — 11 интерактивных модулей с упором на автоматизацию: от основ работы с данными, Data Quality и архитектуры DWH до SQL-сверок, SCD Type 2, встроенных проверок на Python (`Pydantic`, `Pandera`, `Great Expectations`, `Soda Core`, `DuckDB`), автотестов на `PyTest` + `testcontainers`, `dbt`, Quality Gates в `Airflow`/`Prefect`, CI/CD и сквозного проекта со шпаргалкой.
* [**Техники тест-дизайна: Практика для QA-инженеров**](https://qalify.ru/#/course/test-design/01_intro_and_fundamentals) — 9 интерактивных модулей по ключевым техникам тест-дизайна (EP, BVA, таблицы решений, переходы состояний, Pairwise, Use Cases, эвристики) с практическими заданиями и эталонными решениями.
* [**Apache Kafka: От Новичка до Проектирования Систем**](https://qalify.ru/#/course/kafka/01_intro_and_concepts) — 8 интерактивных модулей с практикой в CLI, кодом на Python, развертыванием кластера KRaft в Docker и вопросами для самопроверки.

### 📚 Статьи и база знаний
Блог содержит статьи, практические разборы и готовые паттерны автотестирования:

* 🐍 **Python & PyTest**:
  * [Фикстуры в PyTest: от новичка до профессионала](https://qalify.ru/#/article/pytest-fixtures-best-practices) — скоупы, `yield`-очистка, параметризация, фабрики и `conftest.py`.
  * [Паттерны проектирования в автоматизации](https://qalify.ru/#/article/qa-design-patterns-python) — Page Object, Page Element, Singleton, Builder, Facade, Screenplay.
  * [Live Coding и алгоритмы на собеседовании](https://qalify.ru/#/article/python-interview-algorithms) — 12 задач с разбором Big O и решениями.
* 🌐 **API & Микросервисы**:
  * [Тестирование Apache Kafka](https://qalify.ru/#/article/kafka-testing-guide) — архитектура (брокеры, партиции, KRaft), ручное тестирование (Postman, Kafka UI, kcat) и автотесты на Python (confluent-kafka, pytest, testcontainers).
  * [Тестирование GraphQL](https://qalify.ru/#/article/graphql-testing-guide) — Queries, Mutations, Subscriptions, Introspection, Python библиотеки (gql, httpx, sgqlc), моки и безопасность.
  * [Тестирование gRPC сервисов](https://qalify.ru/#/article/grpc-testing-guide) — Protobuf, HTTP/2, PyTest стабы, моки gRPC-сервера и нагрузка через `ghz`.
  * [Виды и тестирование авторизации](https://qalify.ru/#/article/authorization-testing-guide) — Basic Auth, JWT, OAuth 2.0, RBAC, ABAC, BOLA/IDOR.
* 🐳 **DevOps & Инфраструктура**:
  * [Docker для QA-инженеров](https://qalify.ru/#/article/docker-for-qa-engineers) — Docker Compose, FastAPI, PyTest, Allure и деплой в CI/CD.
  * [Linux для QA-инженера](https://qalify.ru/#/article/linux-for-qa-engineers) — 50+ консольных команд, разбор логов (`journalctl`, `jq`) и сетевая диагностика (`curl`, `tcpdump`).
* 🤖 **ИИ & Инструменты**:
  * [ИИ в тестировании ПО 2026](https://qalify.ru/#/article/ai-in-software-testing-2026) — генеративные модели (DeepSeek, Qwen, Claude, Mistral) в повседневных задачах QA.
  * [Playwright vs Selenium](https://qalify.ru/#/article/playwright-vs-selenium) — архитектурное сравнение двух гигантов E2E-автоматизации.

---

## ⚡ Особенности платформы

* **🚀 Высокая скорость работы**: Клиентская маршрутизация на чистом JavaScript без тяжелых сторонних фреймворков.
* **🔍 Мгновенный поиск**: Интерактивный поиск по названию, тегам и категориям статей с поддержкой хоткея (`Ctrl+K` / `Cmd+K`).
* **🎨 UI/UX**: Тёмная тема в стиле Cyberpunk/IDE, анимационный эффект частиц Plexus на Canvas и подсветка синтаксиса Tokyo Night.
* **📱 Адаптивность**: Полноценная поддержка мобильных устройств и планшетов.

---

## 🛠 Технологический стек

* **Frontend**: HTML5, Vanilla CSS3 (Custom Variables, CSS Grid, Flexbox), JavaScript (ES6+ Async/Await).
* **Highlighter**: Highlight.js (Tokyo Night Dark theme).
* **Hosting & Domain**: GitHub Pages + Custom Domain (`qalify.ru` via CNAME).

---

## 👤 Автор

**Алексей Чижов** — Fullstack QA Automation Engineer  
* 🌐 Сайт: [qalify.ru](https://qalify.ru/)
* 💼 Хабр Карьера: [alex_chizhov](https://career.habr.com/alex_chizhov)
* 🔗 LinkedIn: [alex-chizhov](https://www.linkedin.com/in/alex-chizhov/)
* 📧 Email: [alex@qalify.ru](mailto:alex@qalify.ru)

---

© 2026 QAlify. Все права защищены.
