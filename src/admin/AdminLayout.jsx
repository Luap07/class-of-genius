
import React from "react";
import { Outlet } from "react-router-dom";

import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";

const AdminLayout = () => {
  return (
    <div className="flex h-screen overflow-hidden bg-[#eef3ff] text-slate-900">

      {/* Sidebar */}
      <AdminSidebar />

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Header */}
        <AdminHeader />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#eef3ff] p-6">

          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>

        </main>

      </div>

    </div>
  );
};

export default AdminLayout;
