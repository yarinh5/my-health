import { db } from "@/lib/firebase";
import { Appointment, AppointmentStatus } from "@/types/appointment";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";

function appointmentsCol() {
  return collection(db, "appointments");
}

function computeStatus(date: string, time: string, current: AppointmentStatus): AppointmentStatus {
  const now = new Date();
  const aptDateTime = new Date(`${date}T${time}`);
  if (aptDateTime < now && current === "upcoming") {
    return "past";
  }
  if (aptDateTime >= now && current === "past") {
    return "upcoming";
  }
  return current;
}

export const cloudAppointmentService = {
  async getAll(): Promise<Appointment[]> {
    const q = query(appointmentsCol(), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);

    const appointments: Appointment[] = [];
    const batch = writeBatch(db);
    let hasChanges = false;

    snap.forEach((d) => {
      const data = d.data() as Appointment;
      // Ensure id is set to doc id if missing
      const apt: Appointment = { ...data, id: data.id || d.id };
      // Recompute status if needed
      const newStatus = computeStatus(apt.date, apt.time, apt.status);
      if (newStatus !== apt.status) {
        hasChanges = true;
        apt.status = newStatus;
        batch.update(d.ref, { status: newStatus });
      }
      appointments.push(apt);
    });

    if (hasChanges) {
      await batch.commit();
    }
    return appointments;
  },

  async getUpcoming(): Promise<Appointment[]> {
    const all = await this.getAll();
    return all
      .filter((a) => a.status === "upcoming")
      .sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`).getTime();
        const dateB = new Date(`${b.date}T${b.time}`).getTime();
        return dateA - dateB;
      });
  },

  async getByRecent(): Promise<Appointment[]> {
    const all = await this.getAll();
    return all.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  },

  async getById(id: string): Promise<Appointment | undefined> {
    const ref = doc(db, "appointments", id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return undefined;
    const data = snap.data() as Appointment;
    return { ...data, id: data.id || snap.id };
  },

  async create(
    data: Omit<Appointment, "id" | "createdAt" | "updatedAt" | "status">,
  ): Promise<Appointment> {
    const now = new Date();
    const aptDateTime = new Date(`${data.date}T${data.time}`);
    const id = crypto.randomUUID();
    const newAppointment: Appointment = {
      ...data,
      id,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      status: aptDateTime < now ? "past" : "upcoming",
    };
    await setDoc(doc(db, "appointments", id), newAppointment);
    return newAppointment;
  },

  async update(
    id: string,
    data: Partial<Omit<Appointment, "id" | "createdAt">>,
  ): Promise<Appointment | null> {
    const ref = doc(db, "appointments", id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const existing = snap.data() as Appointment;
    const newDate = data.date ?? existing.date;
    const newTime = data.time ?? existing.time;
    const status = computeStatus(newDate, newTime, existing.status);
    const updated: Appointment = {
      ...existing,
      ...data,
      status,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(ref, updated, { merge: false });
    return updated;
  },

  async delete(id: string): Promise<boolean> {
    const ref = doc(db, "appointments", id);
    const snap = await getDoc(ref);
    if (!snap.exists()) return false;
    await deleteDoc(ref);
    return true;
  },

  async getNext(): Promise<Appointment | null> {
    const upcoming = await this.getUpcoming();
    return upcoming.length > 0 ? upcoming[0] : null;
    },
};


