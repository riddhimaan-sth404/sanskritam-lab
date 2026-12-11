import { schoolStore, userStore } from "./localStore";

// Local-only Schools API backed by localStore
const schoolsApi = {
  list: async (params = {}) => {
    let list = schoolStore.list();
    if (params.owner_email) {
      list = list.filter((s) => s.owner_email?.toLowerCase() === params.owner_email.toLowerCase());
    }
    if (params.q) {
      const needle = params.q.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(needle) ||
          s.city?.toLowerCase().includes(needle) ||
          s.short_code?.toLowerCase().includes(needle) ||
          s.school_code?.toLowerCase().includes(needle)
      );
    }
    return { data: list };
  },

  findMy: async (ownerEmail) => {
    const r = await schoolsApi.list({ owner_email: ownerEmail });
    return r.data?.[0] || schoolStore.findMy(ownerEmail);
  },

  get: async (id) => {
    const base = schoolStore.get(id);
    if (!base) return null;
    return {
      ...base,
      classes: schoolStore.classes.list(id),
      teachers: schoolStore.teachers.list(id),
      students: schoolStore.students.list(id)
    };
  },

  create: async (body) => schoolStore.create(body),

  update: async (id, body) => schoolStore.update(id, body),

  deactivate: async (id) => schoolStore.update(id, { status: "inactive" }),

  claim: async (id) => schoolStore.get(id),

  listClasses: async (schoolId) => schoolStore.classes.list(schoolId),

  createClass: async (schoolId, name) => schoolStore.classes.create(schoolId, name),

  deactivateClass: async (schoolId, classId) => schoolStore.classes.deactivate(schoolId, classId),

  createSection: async (schoolId, classId, name) => schoolStore.classes.createSection(schoolId, classId, name),

  deactivateSection: async (schoolId, classId, sectionId) =>
    schoolStore.classes.deactivateSection(schoolId, classId, sectionId),

  listStudents: async (schoolId) => ({ data: schoolStore.students.list(schoolId) }),

  createStudent: async (schoolId, body) => schoolStore.students.create(schoolId, body),

  updateStudent: async (schoolId, studentId, body) => schoolStore.students.update(schoolId, studentId, body),

  deactivateStudent: async (schoolId, studentId) => schoolStore.students.deactivate(schoolId, studentId),

  listTeachers: async (schoolId) => schoolStore.teachers.list(schoolId),

  createTeacher: async (schoolId, body) => schoolStore.teachers.create(schoolId, body),

  deactivateTeacher: async (schoolId, teacherId) => schoolStore.teachers.deactivate(schoolId, teacherId),

  joinLab: async (schoolCode, labCode) => {
    const sCode = (schoolCode || "").trim().toUpperCase();
    const lCode = (labCode || "").trim().toUpperCase();
    const school = schoolStore.list().find(
      (s) => (s.short_code || s.school_code || "").toUpperCase() === sCode
    );
    if (!school) throw new Error("Invalid school or lab code");
    const student = schoolStore.students.list(school.id).find(
      (st) => (st.lab_code || "").toUpperCase() === lCode
    );
    if (!student && school.lab_code?.toUpperCase() !== lCode) {
      throw new Error("Invalid school or lab code");
    }
    return {
      student_id: student?.id || "guest-lab",
      name: student?.name || "Student",
      school_id: school.id,
      school_name: school.name,
      lab_code: lCode
    };
  },

  resolveLogin: async (login) => {
    const needle = (login || "").trim().toLowerCase();
    const u = userStore.list().find((usr) => usr.username?.toLowerCase() === needle);
    if (u?.email) return { email: u.email };
    const school = schoolStore.list().find(
      (s) =>
        (s.short_code || s.school_code || "").toLowerCase() === needle ||
        s.name?.toLowerCase() === needle
    );
    if (school?.owner_email) return { email: school.owner_email };
    return null;
  },

  teacherRegister: async (schoolId, body) => schoolStore.teachers.create(schoolId, body),

  getSettings: async (schoolId) => {
    const school = schoolStore.get(schoolId);
    return school?.settings || { pronunciation_feedback: true, allow_student_recording: true };
  },

  putSettings: async (schoolId, body) => {
    const school = schoolStore.get(schoolId);
    if (school) {
      school.settings = { ...(school.settings || {}), ...body };
      schoolStore.update(schoolId, { settings: school.settings });
    }
    return school?.settings;
  }
};

export { schoolsApi };
