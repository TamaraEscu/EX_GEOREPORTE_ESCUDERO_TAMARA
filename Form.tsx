import React, { useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  View,
  Linking,
} from "react-native";

import { Report, ReportStatus, states, categories } from "./data";
import { locate, photograph } from "./peripherals";
import { s, Button, Field, Options, teal } from "./ui";

export function Form({
  initial,
  save,
}: {
  initial: Report;
  save: (r: Report) => boolean;
}) {
  const [r, set] = useState(initial);
  const [gps, setGps] = useState(false),
    [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState(""),
    [photoError, setPhotoError] = useState("");
  const [submitted, submit] = useState(false);
  const locked = useRef(false);
  function update(patch: Partial<Report>) {
    set((old) => ({ ...old, ...patch }));
  }
  async function position() {
    setGps(true);
    setIssue("");
    try {
      update({ location: await locate() });
    } catch (e) {
      setIssue(e instanceof Error ? e.message : "No se obtuvo la ubicación.");
    } finally {
      setGps(false);
    }
  }
  useEffect(() => {
    if (!initial.id) void position();
  }, []);
  async function picture(camera: boolean) {
    setBusy(true);
    setPhotoError("");
    try {
      const photo = await photograph(camera);
      if (photo) update({ photo });
    } catch {
      setPhotoError(
        "No se pudo cargar la foto. Comprueba los permisos o elige otra imagen.",
      );
    } finally {
      setBusy(false);
    }
  }
  const invalidTitle = r.title.trim().length < 3,
    invalidDescription = r.description.trim().length < 5;
  const invalid =
    invalidTitle ||
    invalidDescription ||
    !r.category ||
    !r.photo ||
    !r.location;
  function send() {
    submit(true);
    if (locked.current || invalid || busy || gps) return;
    locked.current = true;
    if (!save(r)) locked.current = false;
  }
  return (
    <ScrollView
      contentContainerStyle={s.body}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.title}>{r.id ? "Editar reporte" : "Nuevo reporte"}</Text>
      <Text style={s.small}>
        Completa todos los campos. El reporte se guarda en este dispositivo.
      </Text>
      <Field
        label="Título"
        value={r.title}
        placeholder="Ej. Bache frente a la plaza"
        maxLength={85}
        onChangeText={(title) => update({ title })}
        error={
          submitted && invalidTitle ? "Escribe al menos 3 caracteres." : ""
        }
      />
      <Field
        label="Descripción"
        value={r.description}
        multiline
        maxLength={800}
        placeholder="¿Qué ocurre y dónde?"
        onChangeText={(description) => update({ description })}
        error={
          submitted && invalidDescription
            ? "Escribe al menos 5 caracteres."
            : ""
        }
      />
      <Text style={s.label}>Categoría</Text>
      <Options
        values={categories}
        value={r.category}
        change={(category) => update({ category })}
      />
      {submitted && !r.category && (
        <Text style={s.error}>Selecciona una categoría.</Text>
      )}
      <Text style={s.label}>Prioridad</Text>
      <Options
        values={["Baja", "Media", "Alta"]}
        value={r.priority}
        change={(priority) => update({ priority })}
      />
      <Text style={s.label}>Estado</Text>
      <Options
        values={states}
        value={r.status}
        change={(status) => update({ status: status as ReportStatus })}
      />
      <View style={s.card}>
        <Text style={s.label}>Evidencia fotográfica</Text>
        {!!r.photo && (
          <Image
            resizeMode="contain"
            source={{ uri: r.photo }}
            style={s.photo}
          />
        )}
        <View style={s.wrap}>
          <Button
            label="Cámara"
            icon="camera"
            disabled={busy || gps}
            action={() => picture(true)}
          />
          <Button
            secondary
            label="Galería"
            icon="images"
            disabled={busy || gps}
            action={() => picture(false)}
          />
        </View>
        {busy && <ActivityIndicator color={teal} />}
        {!!photoError && <Text style={s.error}>{photoError}</Text>}
        {submitted && !r.photo && <Text style={s.error}>Agrega una foto.</Text>}
      </View>
      <View style={s.card}>
        <Text style={s.label}>Ubicación GPS</Text>
        {!!r.location && <Text style={s.small}>{r.location}</Text>}
        {!!issue && <Text style={s.error}>{issue}</Text>}
        <Button
          secondary
          icon="locate"
          label={
            gps
              ? "Buscando señal…"
              : r.location
                ? "Actualizar ubicación"
                : "Reintentar GPS"
          }
          disabled={gps || busy}
          action={position}
        />
        {(!!issue || !!photoError) && (
          <Button
            secondary
            label="Abrir ajustes"
            action={() => void Linking.openSettings()}
          />
        )}
      </View>
      {submitted && invalid && (
        <Text style={s.error}>
          Revisa los campos, la foto y la ubicación antes de guardar.
        </Text>
      )}
      <Button
        label={r.id ? "Guardar cambios" : "Guardar reporte"}
        icon="checkmark"
        action={send}
        disabled={busy || gps}
      />
    </ScrollView>
  );
}
