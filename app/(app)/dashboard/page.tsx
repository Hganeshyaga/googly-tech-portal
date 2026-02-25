export default function DashboardPage() {
  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">
          Welcome to Googly Tech Staffing internal portal.
        </p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[
          { title: "Candidates", value: "0", sub: "Ready to onboard" },
          { title: "Clients", value: "0", sub: "Active accounts" },
          { title: "Submissions", value: "0", sub: "This week" },
          { title: "Pipeline", value: "0", sub: "Open items" },
        ].map((card) => (
          <div
            key={card.title}
            className="bg-white rounded-2xl border shadow-sm p-6"
          >
            <p className="text-sm text-slate-500">{card.title}</p>
            <p className="text-3xl font-semibold text-slate-900 mt-2">
              {card.value}
            </p>
            <p className="text-sm text-slate-500 mt-2">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Layout: Quick Actions + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900">Quick actions</h2>
          <p className="text-sm text-slate-500 mt-1">
            Start common tasks quickly.
          </p>

          <div className="mt-5 space-y-3">
            <button className="w-full rounded-xl bg-slate-900 text-white py-3 font-medium hover:bg-slate-800">
              + Add Candidate
            </button>
            <button className="w-full rounded-xl border py-3 font-medium hover:bg-slate-50">
              + Add Client
            </button>
            <button className="w-full rounded-xl border py-3 font-medium hover:bg-slate-50">
              + Create Submission
            </button>
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 border p-4">
            <p className="text-sm font-medium text-slate-900">Next steps</p>
            <ul className="text-sm text-slate-600 mt-2 list-disc ml-5 space-y-1">
              <li>Create first user roles</li>
              <li>Connect tables to UI</li>
              <li>Enable invite flow</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Recent activity
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Latest actions will appear here.
          </p>

          <div className="mt-6 space-y-4">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <p className="font-medium text-slate-900">Portal initialized</p>
                <p className="text-sm text-slate-500">
                  Next.js + Supabase configured
                </p>
              </div>
              <p className="text-sm text-slate-400">Just now</p>
            </div>

            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <p className="font-medium text-slate-900">Dashboard created</p>
                <p className="text-sm text-slate-500">Admin landing page</p>
              </div>
              <p className="text-sm text-slate-400">Today</p>
            </div>

            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-slate-900">Waiting for data</p>
                <p className="text-sm text-slate-500">
                  Candidates / Clients / Submissions
                </p>
              </div>
              <p className="text-sm text-slate-400">Today</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}