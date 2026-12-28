
import dbConnect from "@/lib/db";
import Appointment from "@/models/appointment";
import MotherInfo from "@/models/mother-info";
import PaymentEntry from "@/models/payment-history";

const YEAR = 2025;

const startOfYear = new Date(YEAR, 0, 1);
const endOfYear = new Date(YEAR + 1, 0, 1);

export async function getKpiData() {
  await dbConnect();

  // 1. Total Patients registered in 2025
  const totalPatients = await MotherInfo.countDocuments({
    createdAt: { $gte: startOfYear, $lt: endOfYear },
  });

  // 2. Active Clients registered in 2025
  const activeClients = await MotherInfo.countDocuments({
    createdAt: { $gte: startOfYear, $lt: endOfYear },
    status: { $ne: "closed" },
  });

  // 3. New Patient Intake in 2025
  const newPatientIntake = totalPatients;

  // 4. Total Appointments in 2025
  const totalAppointments = await Appointment.countDocuments({
    date: { $gte: startOfYear, $lt: endOfYear },
  });

  // 5. Total Revenue received in 2025
  const revenueAgg = await PaymentEntry.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfYear, $lt: endOfYear },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
      },
    },
  ]);

  const revenue = `R ${
    revenueAgg[0]?.total?.toLocaleString() || "0"
  }`;

  // 6. Mothers Due in 2025
  const mothersDueThisMonth = await MotherInfo.countDocuments({
    edd: { $gte: startOfYear, $lt: endOfYear },
  });

  // 7. Total Payments received in 2025
  const paymentsAgg = await PaymentEntry.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfYear, $lt: endOfYear },
      },
    },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: "$amount" },
      },
    },
  ]);

  const paymentsThisMonth = `R ${
    paymentsAgg[0]?.totalPayments?.toLocaleString() || "0"
  }`;

  return {
    totalPatients,
    activeClients,
    newPatientIntake,
    totalAppointments,
    revenue,
    mothersDueThisMonth,
    paymentsThisMonth,
  };
}

export async function getMonthlyIntakeData() {
  await dbConnect();

  const monthlyData = await MotherInfo.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfYear, $lt: endOfYear },
      },
    },
    {
      $group: {
        _id: { $month: "$createdAt" },
        intake: { $sum: 1 },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  return monthNames.map((name, idx) => {
    const monthData = monthlyData.find((d) => d._id === idx + 1);

    return {
      month: name,
      intake: monthData ? monthData.intake : 0,
    };
  });
}

export async function getAppointmentStatusData() {
  await dbConnect();

  const appointmentStatusData = await Appointment.aggregate([
    {
      $match: {
        date: { $gte: startOfYear, $lt: endOfYear },
      },
    },
    {
      $group: {
        _id: "$status",
        value: { $sum: 1 },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);

  return appointmentStatusData.map((item) => ({
    status: item._id,
    value: item.value,
  }));
}

export async function getMonthDuePatients() {
  await dbConnect();

  const patients = await MotherInfo.find({
    edd: { $gte: startOfYear, $lt: endOfYear },
  }).select("fullName edd");

  return patients.map((p, idx) => ({
    id: idx + 1,
    name: p.fullName,
    dueDate: p.edd
      ? new Date(p.edd).toLocaleDateString()
      : "-",
  }));
}

export async function getPatientsForMonth(
  year: number,
  month: number
) {
  await dbConnect();

  // Only allow months within 2025
  if (year !== YEAR || month < 0 || month > 11) {
    return [];
  }

  const startOfMonth = new Date(YEAR, month, 1);
  const endOfMonth = new Date(YEAR, month + 1, 1);

  const patients = await MotherInfo.find({
    edd: { $gte: startOfMonth, $lt: endOfMonth },
  }).select("fullName edd");

  return patients.map((p, idx) => ({
    id: idx + 1,
    name: p.fullName,
    dueDate: p.edd,
  }));
}

export async function getMonthlyRevenueData() {
  await dbConnect();

  const monthlyRevenue = await PaymentEntry.aggregate([
    {
      $match: {
        createdAt: { $gte: startOfYear, $lt: endOfYear },
      },
    },
    {
      $group: {
        _id: { $month: "$createdAt" },
        totalRevenue: { $sum: "$amount" },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  return monthNames.map((name, idx) => {
    const revenueData = monthlyRevenue.find(
      (d) => d._id === idx + 1
    );

    return {
      month: name,
      revenue: revenueData ? revenueData.totalRevenue : 0,
    };
  });
}
