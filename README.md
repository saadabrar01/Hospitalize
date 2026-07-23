# Hospitalize

A cross-platform healthcare app connecting patients and doctors through seamless appointment booking, real-time queue management, and secure medical records.

Patients explore specialists and book appointments with push notifications, while doctors manage schedules, track consultations, and review patient history. Built with React Native, Firebase, and FastAPI for reliable, offline-capable healthcare access.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Appointment push notifications

The patient booking screen sends the appointment to the FastAPI service. That
service writes `AppointmentfromDoctor`, creates an in-app notification, and
sends FCM to the doctor's saved device token.

1. Add `EXPO_PUBLIC_API_URL` from `.env.example` to your existing `.env`, and
   set it to your computer's LAN IPv4 address (for example,
   `http://192.168.1.10:8000`). A real phone cannot reach `localhost`; the
   Android emulator can use `http://10.0.2.2:8000`.
2. In a second terminal, run:

   ```bash
   cd hospitalize-backend
   python -m pip install -r requirements.txt
   python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

3. Confirm `http://YOUR_LAN_IP:8000/health` returns `{"status":"ok"}`.
4. Sign in to the doctor account on an Android development build. The app asks
   for notification permission and saves its FCM token in `doctors/{uid}`.
   Then book an appointment from a patient account.

`google-services.json` is Android app configuration; the Admin service-account
JSON belongs only in `hospitalize-backend` and is ignored by Git. Push
notifications are unavailable in Expo Go on Android from SDK 53 onward, so use
a development build or a release build.

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
