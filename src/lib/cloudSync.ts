import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AssignmentItem,
  CertificationItem,
  FlashcardItem,
  InternshipItem,
  ItemProgress,
  NoteEntry,
  ProjectItem,
  ResourceItem,
  SkillPathState,
  StudySession,
  UserSettings,
} from '../types';

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

function clampNum(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

export async function ensureUserSeededInCloud(uid: string, localState: SkillPathState) {
  const userDocRef = doc(db, 'users', uid);
  let snap;
  try {
    snap = await getDoc(userDocRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (snap.exists()) {
    return;
  }

  // First time signing in: create user profile + seed local state cleanly
  try {
    await setDoc(userDocRef, {
      uid,
      learnerName: clampStr(localState.settings.learnerName || 'CS Engineering Student', 100),
      roleGoal: clampStr(localState.settings.roleGoal, 150),
      theme: localState.settings.theme === 'light' ? 'light' : 'dark',
      dailyTargetMinutes: clampNum(localState.settings.dailyTargetMinutes || 60, 15, 480),
      learningStartDate: clampStr(localState.settings.learningStartDate, 20),
      notifications: {
        dailyReminder: Boolean(localState.settings.notifications?.dailyReminder),
        assignmentAlerts: Boolean(localState.settings.notifications?.assignmentAlerts),
        achievementToasts: Boolean(localState.settings.notifications?.achievementToasts),
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
  }

  // Batch seed subcollections in chunks <= 400
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  for (const [itemId, prog] of Object.entries(localState.itemProgress)) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'itemProgress', itemId), {
        ownerUid: uid,
        itemId,
        completed: Boolean(prog.completed),
        completedAt: clampStr(prog.completedAt, 40),
        personalNotes: clampStr(prog.personalNotes, 10000),
        importantCommands: clampStr(prog.importantCommands, 10000),
        keyTakeaways: clampStr(prog.keyTakeaways, 5000),
        externalUrl: clampStr(prog.externalUrl, 500),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const [courseId, note] of Object.entries(localState.courseNotes)) {
    if (!note) continue;
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'courseNotes', courseId), {
        ownerUid: uid,
        courseId,
        note: clampStr(note, 20000),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const s of localState.studySessions) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'studySessions', s.id), {
        ownerUid: uid,
        date: clampStr(s.date, 20),
        startedAt: clampStr(s.startedAt, 40),
        durationMinutes: clampNum(s.durationMinutes, 1, 1440),
        subject: s.subject,
        courseId: clampStr(s.courseId, 128),
        itemId: clampStr(s.itemId, 128),
        notes: clampStr(s.notes, 5000),
        createdAt: serverTimestamp(),
      })
    );
  }

  for (const n of localState.notes) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'notes', n.id), {
        ownerUid: uid,
        title: clampStr(n.title, 200),
        content: clampStr(n.content, 30000),
        codeSnippet: clampStr(n.codeSnippet, 20000),
        subject: n.subject,
        courseId: clampStr(n.courseId, 128),
        itemId: clampStr(n.itemId, 128),
        createdAt: clampStr(n.createdAt, 40),
        updatedAt: clampStr(n.updatedAt, 40),
        serverUpdatedAt: serverTimestamp(),
      })
    );
  }

  for (const a of localState.assignments) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'assignments', a.id), {
        ownerUid: uid,
        title: clampStr(a.title, 200),
        description: clampStr(a.description, 2000),
        subject: a.subject,
        deadline: clampStr(a.deadline, 20),
        priority: a.priority,
        completed: Boolean(a.completed),
        completedAt: clampStr(a.completedAt, 40),
        sourceType: a.sourceType,
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const p of localState.projects) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'projects', p.id), {
        ownerUid: uid,
        name: clampStr(p.name, 200),
        description: clampStr(p.description, 4000),
        subject: p.subject,
        technologies: (p.technologies ?? []).slice(0, 20).map((t) => clampStr(t, 60)),
        startDate: clampStr(p.startDate, 20),
        targetDate: clampStr(p.targetDate, 20),
        status: p.status,
        githubUrl: clampStr(p.githubUrl, 500),
        notes: clampStr(p.notes, 10000),
        weekTag: clampStr(p.weekTag, 100),
        isRoadmapTemplate: Boolean(p.isRoadmapTemplate),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const r of localState.resources) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'resources', r.id), {
        ownerUid: uid,
        name: clampStr(r.name, 200),
        subject: r.subject,
        description: clampStr(r.description, 2000),
        url: clampStr(r.url, 500),
        cost: r.cost,
        completed: Boolean(r.completed),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const f of localState.flashcards) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'flashcards', f.id), {
        ownerUid: uid,
        subject: f.subject,
        front: clampStr(f.front, 1000),
        back: clampStr(f.back, 3000),
        mastered: Boolean(f.mastered),
        reviewCount: clampNum(f.reviewCount ?? 0, 0, 100000),
        lastReviewedAt: clampStr(f.lastReviewedAt, 40),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const c of localState.certifications) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'certifications', c.id), {
        ownerUid: uid,
        name: clampStr(c.name, 200),
        provider: clampStr(c.provider, 150),
        subject: c.subject,
        targetDate: clampStr(c.targetDate, 20),
        status: c.status,
        progressPercent: clampNum(c.progressPercent ?? 0, 0, 100),
        credentialUrl: clampStr(c.credentialUrl, 500),
        notes: clampStr(c.notes, 3000),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (const i of localState.internships) {
    ops.push((batch) =>
      batch.set(doc(db, 'users', uid, 'internships', i.id), {
        ownerUid: uid,
        company: clampStr(i.company, 200),
        role: clampStr(i.role, 200),
        location: clampStr(i.location, 150),
        deadline: clampStr(i.deadline, 20),
        status: i.status,
        applicationUrl: clampStr(i.applicationUrl, 500),
        notes: clampStr(i.notes, 4000),
        updatedAt: serverTimestamp(),
      })
    );
  }

  for (let i = 0; i < ops.length; i += 350) {
    const chunk = ops.slice(i, i + 350);
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }
}

export function subscribeUserCloudState(
  uid: string,
  onPatch: (updater: (prev: SkillPathState) => SkillPathState) => void
): () => void {
  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        onPatch((prev) => ({
          ...prev,
          settings: {
            learnerName: d.learnerName ?? prev.settings.learnerName,
            roleGoal: d.roleGoal ?? prev.settings.roleGoal,
            theme: d.theme === 'light' ? 'light' : 'dark',
            dailyTargetMinutes: d.dailyTargetMinutes ?? 60,
            learningStartDate: d.learningStartDate ?? prev.settings.learningStartDate,
            notifications: d.notifications ?? prev.settings.notifications,
          },
        }));
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'itemProgress'), where('ownerUid', '==', uid)),
      (snap) => {
        const map: Record<string, ItemProgress> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          map[docSnap.id] = {
            completed: Boolean(d.completed),
            completedAt: d.completedAt || undefined,
            personalNotes: d.personalNotes || '',
            importantCommands: d.importantCommands || '',
            keyTakeaways: d.keyTakeaways || '',
            externalUrl: d.externalUrl || '',
          };
        });
        onPatch((prev) => ({ ...prev, itemProgress: map }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/itemProgress`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'courseNotes'), where('ownerUid', '==', uid)),
      (snap) => {
        const map: Record<string, string> = {};
        snap.forEach((docSnap) => {
          map[docSnap.id] = docSnap.data().note || '';
        });
        onPatch((prev) => ({ ...prev, courseNotes: map }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/courseNotes`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'studySessions'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: StudySession[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            date: d.date,
            startedAt: d.startedAt,
            durationMinutes: d.durationMinutes,
            subject: d.subject,
            courseId: d.courseId,
            itemId: d.itemId || undefined,
            notes: d.notes || '',
          };
        });
        list.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        onPatch((prev) => ({ ...prev, studySessions: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/studySessions`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: NoteEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: d.title || '',
            content: d.content || '',
            codeSnippet: d.codeSnippet || '',
            subject: d.subject,
            courseId: d.courseId || undefined,
            itemId: d.itemId || undefined,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        onPatch((prev) => ({ ...prev, notes: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notes`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'assignments'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: AssignmentItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: d.title,
            description: d.description || '',
            subject: d.subject,
            deadline: d.deadline,
            priority: d.priority,
            completed: Boolean(d.completed),
            completedAt: d.completedAt || undefined,
            sourceType: d.sourceType,
          };
        });
        onPatch((prev) => ({ ...prev, assignments: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/assignments`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'projects'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: ProjectItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: d.name,
            description: d.description || '',
            subject: d.subject,
            technologies: Array.isArray(d.technologies) ? d.technologies : [],
            startDate: d.startDate || '',
            targetDate: d.targetDate || '',
            status: d.status,
            githubUrl: d.githubUrl || '',
            notes: d.notes || '',
            weekTag: d.weekTag || undefined,
            isRoadmapTemplate: Boolean(d.isRoadmapTemplate),
          };
        });
        onPatch((prev) => ({ ...prev, projects: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/projects`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'resources'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: ResourceItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: d.name,
            subject: d.subject,
            description: d.description || '',
            url: d.url,
            cost: d.cost,
            completed: Boolean(d.completed),
          };
        });
        onPatch((prev) => ({ ...prev, resources: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/resources`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'flashcards'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: FlashcardItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            subject: d.subject,
            front: d.front,
            back: d.back,
            mastered: Boolean(d.mastered),
            reviewCount: d.reviewCount ?? 0,
            lastReviewedAt: d.lastReviewedAt || '',
          };
        });
        onPatch((prev) => ({ ...prev, flashcards: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/flashcards`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'certifications'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: CertificationItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: d.name,
            provider: d.provider || '',
            subject: d.subject,
            targetDate: d.targetDate || '',
            status: d.status,
            progressPercent: d.progressPercent ?? 0,
            credentialUrl: d.credentialUrl || '',
            notes: d.notes || '',
          };
        });
        onPatch((prev) => ({ ...prev, certifications: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/certifications`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'internships'), where('ownerUid', '==', uid)),
      (snap) => {
        const list: InternshipItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            company: d.company,
            role: d.role,
            location: d.location || '',
            deadline: d.deadline || '',
            status: d.status,
            applicationUrl: d.applicationUrl || '',
            notes: d.notes || '',
          };
        });
        onPatch((prev) => ({ ...prev, internships: list }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/internships`)
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

// Individual cloud write helpers
export async function cloudSaveSettings(uid: string, settings: UserSettings) {
  const path = `users/${uid}`;
  try {
    await setDoc(
      doc(db, 'users', uid),
      {
        learnerName: clampStr(settings.learnerName || 'CS Engineering Student', 100),
        roleGoal: clampStr(settings.roleGoal, 150),
        theme: settings.theme === 'light' ? 'light' : 'dark',
        dailyTargetMinutes: clampNum(settings.dailyTargetMinutes || 60, 15, 480),
        learningStartDate: clampStr(settings.learningStartDate, 20),
        notifications: settings.notifications,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cloudSaveItemProgress(uid: string, itemId: string, prog: ItemProgress) {
  const path = `users/${uid}/itemProgress/${itemId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'itemProgress', itemId), {
      ownerUid: uid,
      itemId,
      completed: Boolean(prog.completed),
      completedAt: clampStr(prog.completedAt, 40),
      personalNotes: clampStr(prog.personalNotes, 10000),
      importantCommands: clampStr(prog.importantCommands, 10000),
      keyTakeaways: clampStr(prog.keyTakeaways, 5000),
      externalUrl: clampStr(prog.externalUrl, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveCourseNote(uid: string, courseId: string, note: string) {
  const path = `users/${uid}/courseNotes/${courseId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'courseNotes', courseId), {
      ownerUid: uid,
      courseId,
      note: clampStr(note, 20000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudCreateStudySession(uid: string, s: StudySession) {
  const path = `users/${uid}/studySessions/${s.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'studySessions', s.id), {
      ownerUid: uid,
      date: clampStr(s.date, 20),
      startedAt: clampStr(s.startedAt, 40),
      durationMinutes: clampNum(s.durationMinutes, 1, 1440),
      subject: s.subject,
      courseId: clampStr(s.courseId, 128),
      itemId: clampStr(s.itemId, 128),
      notes: clampStr(s.notes, 5000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function cloudDeleteDoc(uid: string, subcol: string, id: string) {
  const path = `users/${uid}/${subcol}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcol, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function cloudSaveNote(uid: string, n: NoteEntry) {
  const path = `users/${uid}/notes/${n.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', n.id), {
      ownerUid: uid,
      title: clampStr(n.title, 200),
      content: clampStr(n.content, 30000),
      codeSnippet: clampStr(n.codeSnippet, 20000),
      subject: n.subject,
      courseId: clampStr(n.courseId, 128),
      itemId: clampStr(n.itemId, 128),
      createdAt: clampStr(n.createdAt, 40),
      updatedAt: clampStr(n.updatedAt, 40),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveAssignment(uid: string, a: AssignmentItem) {
  const path = `users/${uid}/assignments/${a.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'assignments', a.id), {
      ownerUid: uid,
      title: clampStr(a.title, 200),
      description: clampStr(a.description, 2000),
      subject: a.subject,
      deadline: clampStr(a.deadline, 20),
      priority: a.priority,
      completed: Boolean(a.completed),
      completedAt: clampStr(a.completedAt, 40),
      sourceType: a.sourceType,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveProject(uid: string, p: ProjectItem) {
  const path = `users/${uid}/projects/${p.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'projects', p.id), {
      ownerUid: uid,
      name: clampStr(p.name, 200),
      description: clampStr(p.description, 4000),
      subject: p.subject,
      technologies: (p.technologies ?? []).slice(0, 20).map((t) => clampStr(t, 60)),
      startDate: clampStr(p.startDate, 20),
      targetDate: clampStr(p.targetDate, 20),
      status: p.status,
      githubUrl: clampStr(p.githubUrl, 500),
      notes: clampStr(p.notes, 10000),
      weekTag: clampStr(p.weekTag, 100),
      isRoadmapTemplate: Boolean(p.isRoadmapTemplate),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveResource(uid: string, r: ResourceItem) {
  const path = `users/${uid}/resources/${r.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'resources', r.id), {
      ownerUid: uid,
      name: clampStr(r.name, 200),
      subject: r.subject,
      description: clampStr(r.description, 2000),
      url: clampStr(r.url, 500),
      cost: r.cost,
      completed: Boolean(r.completed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveFlashcard(uid: string, f: FlashcardItem) {
  const path = `users/${uid}/flashcards/${f.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'flashcards', f.id), {
      ownerUid: uid,
      subject: f.subject,
      front: clampStr(f.front, 1000),
      back: clampStr(f.back, 3000),
      mastered: Boolean(f.mastered),
      reviewCount: clampNum(f.reviewCount ?? 0, 0, 100000),
      lastReviewedAt: clampStr(f.lastReviewedAt, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveCertification(uid: string, c: CertificationItem) {
  const path = `users/${uid}/certifications/${c.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'certifications', c.id), {
      ownerUid: uid,
      name: clampStr(c.name, 200),
      provider: clampStr(c.provider, 150),
      subject: c.subject,
      targetDate: clampStr(c.targetDate, 20),
      status: c.status,
      progressPercent: clampNum(c.progressPercent ?? 0, 0, 100),
      credentialUrl: clampStr(c.credentialUrl, 500),
      notes: clampStr(c.notes, 3000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function cloudSaveInternship(uid: string, i: InternshipItem) {
  const path = `users/${uid}/internships/${i.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'internships', i.id), {
      ownerUid: uid,
      company: clampStr(i.company, 200),
      role: clampStr(i.role, 200),
      location: clampStr(i.location, 150),
      deadline: clampStr(i.deadline, 20),
      status: i.status,
      applicationUrl: clampStr(i.applicationUrl, 500),
      notes: clampStr(i.notes, 4000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

const USER_SUBCOLLECTIONS = [
  'itemProgress',
  'courseNotes',
  'studySessions',
  'notes',
  'assignments',
  'projects',
  'resources',
  'flashcards',
  'certifications',
  'internships',
] as const;

export async function cloudResetUserWorkspace(uid: string, freshState: SkillPathState) {
  // Delete all subcollection documents first so stale records never persist
  const deleteRefs: Array<ReturnType<typeof doc>> = [];
  for (const subcol of USER_SUBCOLLECTIONS) {
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, subcol), where('ownerUid', '==', uid))
      );
      snap.forEach((docSnap) => {
        deleteRefs.push(docSnap.ref);
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/${subcol}`);
    }
  }

  for (let i = 0; i < deleteRefs.length; i += 350) {
    const chunk = deleteRefs.slice(i, i + 350);
    const batch = writeBatch(db);
    chunk.forEach((ref) => batch.delete(ref));
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }

  // Delete user doc and recreate cleanly with fresh state
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
  await ensureUserSeededInCloud(uid, freshState);
}
