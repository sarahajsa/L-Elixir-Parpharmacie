const AdminDjangoPanel = () => {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
  const adminUrl = API_BASE_URL ? `${API_BASE_URL}/admin/` : "http://127.0.0.1:8000/admin/";

  return (
    <div className="min-h-screen w-full">
      <iframe
        src={adminUrl}
        className="w-full h-screen border-none"
        title="Django Admin Panel"
        sandbox="allow-same-origin allow-forms allow-scripts allow-popups"
      />
    </div>
  );
};

export default AdminDjangoPanel;
