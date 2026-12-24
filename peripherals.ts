import * as Picker from "expo-image-picker";
import * as GPS from "expo-location";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

export async function locate() {
  let permission = await GPS.getForegroundPermissionsAsync();
  if (!permission.granted && permission.canAskAgain)
    permission = await GPS.requestForegroundPermissionsAsync();
  if (!permission.granted)
    throw Error("Activa el permiso de ubicación en Ajustes.");
  if (!(await GPS.hasServicesEnabledAsync()))
    throw Error("Activa la ubicación del dispositivo.");
  let watch: GPS.LocationSubscription | undefined;
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = setTimeout(
        () => reject(Error("GPS sin señal. Vuelve a intentar.")),
        12000,
      );
      GPS.watchPositionAsync({ accuracy: GPS.Accuracy.High }, ({ coords: c }) =>
        resolve(
          [
            c.latitude.toFixed(6),
            c.longitude.toFixed(6),
            c.accuracy === null
              ? "Precisión desconocida"
              : "± " + Math.ceil(c.accuracy) + " m",
          ].join("  ·  "),
        ),
      )
        .then((sub) => {
          if (finished) sub.remove();
          else watch = sub;
        })
        .catch(reject);
    });
  } finally {
    finished = true;
    clearTimeout(timer);
    watch?.remove();
  }
}

export async function photograph(camera: boolean) {
  if (camera) {
    let permission = await Picker.getCameraPermissionsAsync();
    if (!permission.granted && permission.canAskAgain)
      permission = await Picker.requestCameraPermissionsAsync();
    if (!permission.granted)
      throw Error("Activa la cámara en Ajustes o usa la galería.");
  }
  const options: Picker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 0.85,
  };
  const result = camera
    ? await Picker.launchCameraAsync(options)
    : await Picker.launchImageLibraryAsync(options);
  if (result.canceled) return;
  const { uri, width, height } = result.assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 960)
    context.resize(width >= height ? { width: 960 } : { height: 960 });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.62,
    base64: true,
  });
  if (!saved.base64 || saved.base64.length > 1400000)
    throw Error("La imagen pesa demasiado. Prueba otra.");
  return "data:image/jpeg;base64," + saved.base64;
}
