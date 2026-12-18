<div dir="rtl" lang="fa">

# پیش‌نیازهای نرم‌افزاری

**فارسی** · [English](software-requirements.md)

برای اجرای مستقیم جنگو و ری‌اکت روی رایانه، ستون **اجرای محلی** را ببینید. اگر می‌خواهید همهٔ سرویس‌ها را در کانتینر اجرا کنید، ستون **داکر** را دنبال کنید. علامت ✅ یعنی آن نرم‌افزار باید روی رایانهٔ شما در دسترس باشد.

| نرم‌افزار | نسخهٔ پیشنهادی | اجرای محلی | داکر |
| --- | --- | :---: | :---: |
| [Git](https://git-scm.com/install/) | آخرین نسخهٔ پایدار | ✅ | ✅ |
| [Python](https://www.python.org/downloads/) | از `3.12` تا `3.14` | ✅ | — |
| [pip](https://pip.pypa.io/en/stable/installation/) | سازگار با نسخهٔ پایتون شما | ✅ | — |
| [Node.js](https://nodejs.org/en/download) | `24 LTS` | ✅ | — |
| [pnpm](https://pnpm.io/installation) | `12.15.0` | ✅ | — |
| [Docker Engine](https://docs.docker.com/engine/install/) یا [Docker Desktop](https://docs.docker.com/desktop/) | آخرین نسخهٔ پایدار | — | ✅ |
| [Docker Compose](https://docs.docker.com/compose/install/) | نسخهٔ ۲ یا ۵ با پشتیبانی از `up --wait` | — | ✅ |
| مرورگر وب | آخرین نسخهٔ پایدار | ✅ | ✅ |

**اجرای محلی**

در [فرایند یکپارچه‌سازی مداوم (CI)](../.github/workflows/ci.yml) از پایتون `3.14` و Node.js نسخهٔ `24` استفاده می‌شود. نسخهٔ pnpm در [فایل تنظیمات فرانت‌اند](../frontend/package.json) مشخص شده است. در حالت پیش‌فرض، برنامه داده‌ها را در SQLite ذخیره می‌کند و کارهای مربوط به اعلان‌ها را همان لحظه انجام می‌دهد. بنابراین نیازی به نصب PostgreSQL و Redis ندارید.

**اجرا با داکر**

بستهٔ Docker Desktop شامل Compose است. اگر در لینوکس از Docker Engine استفاده می‌کنید، با دستور `docker compose version` بررسی کنید که افزونهٔ Compose در دسترس باشد. کانتینرها محیط اجرای برنامه، وابستگی‌ها و سرویس‌های جانبی را فراهم می‌کنند.

[شروع سریع](../README.fa.md#شروع-سریع) · [اجرا با داکر](../README.fa.md#اجرا-با-داکر)

</div>
