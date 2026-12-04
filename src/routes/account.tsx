import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { authClient, authEnabled } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/account")({
  component: AccountPage,
});

function AccountPage() {
  const { user, isPending } = useCurrentUserState();

  if (isPending) {
    return (
      <main className="grid min-h-screen place-items-center">
        <p>Loading account…</p>
      </main>
    );
  }

  if (!user || !authEnabled) {
    return <Navigate to="/login" />;
  }

  return (
    <main className="mx-auto max-w-4xl p-6 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Your Account</h1>
        <p className="text-muted">Manage your profile, security, privacy, and more.</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="danger">Danger</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileSection user={user} />
        </TabsContent>
        <TabsContent value="security">
          <SecuritySection />
        </TabsContent>
        <TabsContent value="sessions">
          <SessionsSection />
        </TabsContent>
        <TabsContent value="privacy">
          <PrivacySection />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsSection />
        </TabsContent>
        <TabsContent value="activity">
          <ActivitySection />
        </TabsContent>
        <TabsContent value="danger">
          <DangerSection />
        </TabsContent>
      </Tabs>
    </main>
  );
}

function ProfileSection({ user }: { user: any }) {
  const [name, setName] = useState(user.name || user.displayName || "");
  const [loading, setLoading] = useState(false);

  async function updateProfile(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await authClient.updateUser({ name });
      if (error) throw new Error(error.message);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-xl font-semibold">Profile Information</h2>
      <form onSubmit={updateProfile} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Display Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={user.email || user.primaryEmail || ""} disabled />
          <p className="text-xs text-muted">Email cannot be changed here.</p>
        </div>
        {user.image && (
          <div>
            <img src={user.image} alt="Avatar" className="h-16 w-16 rounded-full" />
          </div>
        )}
        <div className="space-y-2">
          <Label>Avatar</Label>
          <p className="text-xs text-muted">Upload coming soon. Currently using provider image if available.</p>
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </Card>
  );
}

function SecuritySection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
      });
      if (error) throw new Error(error.message);
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-xl font-semibold">Change Password</h2>
      <form onSubmit={changePassword} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">Current Password</Label>
          <Input id="current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">New Password</Label>
          <Input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm New Password</Label>
          <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Updating…" : "Update password"}
        </Button>
      </form>
      <div className="pt-4 border-t">
        <h3 className="font-medium">Connected Accounts</h3>
        <p className="text-sm text-muted">Google and X are linked via the auth broker. Manage from login if needed.</p>
        <div className="mt-2 space-y-1 text-sm">
          <p>• Google — Connected (broker)</p>
          <p>• X — Connected (broker)</p>
        </div>
        <Button variant="outline" className="mt-2" asChild>
          <Link to="/login">Manage connections</Link>
        </Button>
      </div>
    </Card>
  );
}

function SessionsSection() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function loadSessions() {
    setLoading(true);
    try {
      const { data, error } = await authClient.listSessions();
      if (error) throw new Error(error.message);
      setSessions(data || []);
    } catch (err) {
      toast.error("Could not load sessions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  async function revokeAll() {
    // Demo: revoke all but current would require more logic
    toast.info("Revoke all other sessions feature (demo)");
  }

  return (
    <Card className="p-6 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Active Sessions</h2>
        <div className="space-x-2">
          <Button onClick={loadSessions} disabled={loading} variant="outline">
            {loading ? "Loading…" : "Refresh"}
          </Button>
          <Button onClick={revokeAll} variant="destructive" size="sm">
            Revoke others
          </Button>
        </div>
      </div>
      {sessions.length === 0 ? (
        <p className="text-muted">No sessions found or still loading.</p>
      ) : (
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id} className="flex justify-between border p-3 rounded items-center">
              <div>
                <span className="font-medium">{s.userAgent || "Unknown device"}</span>
                <p className="text-xs text-muted">{new Date(s.createdAt).toLocaleString()} • IP: {s.ipAddress || "unknown"}</p>
              </div>
              <Button size="sm" variant="destructive" onClick={async () => {
                await authClient.revokeSession({ token: s.token });
                toast.success("Session revoked");
                loadSessions();
              }}>
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function PrivacySection() {
  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-xl font-semibold">Privacy & Data</h2>
      <p>Your data stays private. PrivacyByAI prioritizes local processing where possible.</p>
      <div className="space-y-2">
        <Button variant="outline" onClick={() => toast.info("Data export requested — check your email (demo)")}>Export my data</Button>
        <Button variant="outline" onClick={() => toast.info("Download history cleared (demo)")}>Clear activity</Button>
        <Button variant="outline" onClick={() => toast.info("Privacy settings updated (demo)")}>Update privacy preferences</Button>
      </div>
      <p className="text-xs text-muted">Full data controls are available in the privacy dashboard.</p>
    </Card>
  );
}

function NotificationsSection() {
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);

  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-xl font-semibold">Notification Preferences</h2>
      <div className="flex items-center justify-between">
        <div>
          <Label>Email notifications</Label>
          <p className="text-xs text-muted">Product updates and tips</p>
        </div>
        <Switch checked={emailNotifs} onCheckedChange={setEmailNotifs} />
      </div>
      <div className="flex items-center justify-between">
        <div>
          <Label>Security alerts</Label>
          <p className="text-xs text-muted">New login or suspicious activity</p>
        </div>
        <Switch checked={securityAlerts} onCheckedChange={setSecurityAlerts} />
      </div>
      <Button onClick={() => toast.success("Preferences saved (demo)")}>Save preferences</Button>
    </Card>
  );
}

function ActivitySection() {
  const activities = [
    { action: "Signed in", time: "Just now", device: "This device" },
    { action: "Password changed", time: "2 days ago", device: "Mobile" },
    { action: "Account created", time: "1 week ago", device: "Web" },
  ];

  return (
    <Card className="p-6 space-y-4">
      <h2 className="text-xl font-semibold">Recent Activity</h2>
      <ul className="space-y-2">
        {activities.map((a, i) => (
          <li key={i} className="flex justify-between border-b pb-2">
            <span>{a.action} on {a.device}</span>
            <span className="text-muted text-sm">{a.time}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">Full activity log coming soon.</p>
    </Card>
  );
}

function DangerSection() {
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function deleteAccount() {
    if (confirm !== "DELETE") {
      toast.error("Type DELETE to confirm");
      return;
    }
    setLoading(true);
    try {
      const { error } = await authClient.deleteUser();
      if (error) throw new Error(error.message);
      toast.success("Account deleted");
      window.location.href = "/";
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 space-y-4 border-destructive">
      <h2 className="text-xl font-semibold text-destructive">Danger Zone</h2>
      <p>Permanently delete your account and all associated data. This cannot be undone.</p>
      <div className="space-y-2">
        <Label>Type DELETE to confirm</Label>
        <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="DELETE" />
      </div>
      <Button variant="destructive" onClick={deleteAccount} disabled={loading || confirm !== "DELETE"}>
        {loading ? "Deleting…" : "Delete my account"}
      </Button>
    </Card>
  );
}
