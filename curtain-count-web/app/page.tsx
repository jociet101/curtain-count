'use client';

export default function Home() {
  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    await fetch(process.env.NEXT_PUBLIC_API_URL + '/upload', {
      method: 'POST',
      body: formData,
    });
  }

  return (
    <form onSubmit={handleUpload}>
      <input type="file" name="file" accept=".csv" required />
      <button type="submit">Upload CSV</button>
    </form>
  );
}
