"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, homeFor, verifyPassword } from "@/lib/auth";

export type FormState = { error?: string } | undefined;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Please enter your email and password." };

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "That email and password don’t match our records." };
  }
  await createSession(user.id);
  redirect(homeFor(user));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function acceptInvite(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Choose a password of at least 8 characters." };
  if (password !== confirm) return { error: "The two passwords don’t match." };

  const invite = await db.invite.findUnique({ where: { token }, include: { client: { include: { user: true } } } });
  if (!invite || invite.acceptedAt) return { error: "This invitation is no longer valid." };
  if (invite.client.user) return { error: "An account already exists for this invitation. Please sign in." };

  const email = invite.client.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) {
    return { error: "An account with this email already exists. Please sign in." };
  }

  const user = await db.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: {
        email,
        name: invite.client.name,
        role: "CLIENT",
        passwordHash: await hashPassword(password),
        studioId: invite.client.studioId,
        clientId: invite.clientId,
      },
    });
    await tx.invite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });
    return u;
  });

  await createSession(user.id);
  redirect("/portal?welcome=1");
}
