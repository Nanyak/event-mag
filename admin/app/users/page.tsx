"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type User = {
  _id: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  verified: boolean;
  image?: string;
  bio?: string;
  createdAt: string;
};

const emptyUser: Partial<User> = {
  name: "",
  username: "",
  email: "",
  password: "",
  verified: false,
  image: "",
  bio: "",
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        search,
        sortBy,
        sortOrder,
      });
      const res = await fetch(
        `http://localhost:3001/admin/users?${queryParams}`,
        {
          credentials: "include",
        }
      );
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(fetchUsers, 300);
    return () => clearTimeout(debounceTimer);
  }, [search, sortBy, sortOrder]);

  function openAddModal() {
    setEditingUser({ ...emptyUser });
    setModalOpen(true);
  }
  function openEditModal(user: User) {
    setEditingUser({ ...user });
    setModalOpen(true);
  }
  function closeModal() {
    setEditingUser(null);
    setModalOpen(false);
  }
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!editingUser) return;
    setEditingUser({ ...editingUser, [e.target.name]: e.target.value });
  }
  async function handleSave() {
    if (!editingUser) return;
    if (editingUser._id) {
      await fetch(`http://localhost:3001/users/${editingUser._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingUser),
        credentials: "include",
      });
    } else {
      await fetch("http://localhost:3001/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingUser),
        credentials: "include",
      });
    }
    closeModal();
    fetchUsers();
  }

  function openDeleteModal(id: string) {
    setSelectedId(id);
    setDeleteOpen(true);
  }
  function closeDeleteModal() {
    setSelectedId(null);
    setDeleteOpen(false);
  }
  async function handleDelete() {
    if (!selectedId) return;
    await fetch(`http://localhost:3001/users/${selectedId}`, {
      method: "DELETE",
      credentials: "include",
    });
    closeDeleteModal();
    fetchUsers();
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">User Management</h1>
      <Card>
        <div className="p-4">
          <div className="flex justify-between items-center mb-4">
            <Button onClick={openAddModal}>Add User</Button>
            <div className="flex gap-2">
              <Input
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64"
              />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Date</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="username">Username</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() =>
                  setSortOrder(sortOrder === "desc" ? "asc" : "desc")
                }
              >
                {sortOrder === "desc" ? "↓" : "↑"}
              </Button>
            </div>
          </div>
          {loading ? (
            <p>Loading...</p>
          ) : users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <ul className="space-y-4">
              {users.map((user) => (
                <li
                  key={user._id}
                  className="border-b pb-2 flex items-center gap-4"
                >
                  <img
                    src={user.image || "/default-avatar.png"}
                    alt={user.name || user.username}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="font-semibold">
                      {user.name || user.username}
                    </div>
                    <div className="text-sm text-gray-500">
                      @{user.username}
                    </div>
                    <div className="text-xs text-gray-400">{user.bio}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(user)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => openDeleteModal(user._id)}
                  >
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser?._id ? "Edit User" : "Add User"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name *</label>
              <Input
                name="name"
                placeholder="Full Name"
                value={editingUser?.name || ""}
                onChange={handleInputChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Username *
              </label>
              <Input
                name="username"
                placeholder="Username"
                value={editingUser?.username || ""}
                onChange={handleInputChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email *</label>
              <Input
                name="email"
                type="email"
                placeholder="Email Address"
                value={editingUser?.email || ""}
                onChange={handleInputChange}
                required
              />
            </div>
            {!editingUser?._id && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  Password *
                </label>
                <Input
                  name="password"
                  type="password"
                  placeholder="Password"
                  value={editingUser?.password || ""}
                  onChange={handleInputChange}
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">
                Image URL
              </label>
              <Input
                name="image"
                placeholder="Profile Image URL"
                value={editingUser?.image || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Bio</label>
              <Input
                name="bio"
                placeholder="User Bio"
                value={editingUser?.bio || ""}
                onChange={handleInputChange}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="verified"
                name="verified"
                checked={editingUser?.verified || false}
                onChange={(e) => {
                  if (!editingUser) return;
                  setEditingUser({
                    ...editingUser,
                    verified: e.target.checked,
                  });
                }}
                className="h-4 w-4 rounded border-gray-300"
              />
              <label htmlFor="verified" className="text-sm font-medium">
                Verified Account
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editingUser?._id ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to delete this user?</p>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
