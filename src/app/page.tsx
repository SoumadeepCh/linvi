'use client';

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";

const PdfViewer = dynamic(() => import("@/components/PdfViewer"), {
	ssr: false,
});

interface LoadedFileMeta {
  name: string;
  size: number;
  type: string;
}

	export default function Home() {
	const [pdfFile, setPdfFile] = useState<ArrayBuffer | null>(null);
	const [fileMeta, setFileMeta] = useState<LoadedFileMeta | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [recentFiles, setRecentFiles] = useState<(LoadedFileMeta & { id: string; ts: number })[]>([]);

	const closePdf = () => {
		setPdfFile(null);
		setFileMeta(null);
	};

	// Load recent files on mount
	useEffect(() => {
		try {
			const stored = localStorage.getItem('lnview-recent-files');
			if (stored) {
				setRecentFiles(JSON.parse(stored));
			}
		} catch {}
	}, []);

	const handleFiles = useCallback((file: File) => {
		setIsLoading(true);
		const reader = new FileReader();
		reader.onload = (e) => {
			if (e.target?.result) {
				setPdfFile(e.target.result as ArrayBuffer);
				setFileMeta({ name: file.name, size: file.size, type: file.type });
				// Save to recent files
				try {
					const key = 'lnview-recent-files';
					const list = JSON.parse(localStorage.getItem(key) || '[]') as (LoadedFileMeta & { id: string; ts: number })[];
					const id = `${file.name}|${file.size}`;
					const entry = { id, name: file.name, size: file.size, type: file.type, ts: Date.now() };
					const updated = [entry, ...list.filter(i => i.id !== id)].slice(0, 10);
					localStorage.setItem(key, JSON.stringify(updated));
				} catch {}
			}
			setIsLoading(false);
		};
		reader.readAsArrayBuffer(file);
	}, []);

	async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
		if (event.target.files && event.target.files[0]) {
			handleFiles(event.target.files[0]);
		}
	}

	// Enhanced drag & drop anywhere on the landing page
	useEffect(() => {
		function onDrop(e: DragEvent) {
			e.preventDefault();
			if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
				handleFiles(e.dataTransfer.files[0]);
			}
		}
		function onDragOver(e: DragEvent) { e.preventDefault(); }
		window.addEventListener('drop', onDrop);
		window.addEventListener('dragover', onDragOver);
		return () => {
			window.removeEventListener('drop', onDrop);
			window.removeEventListener('dragover', onDragOver);
		};
	}, [handleFiles]);

		return (
			<div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 relative overflow-hidden">
				{/* Animated background elements */}
				<div className="absolute inset-0 overflow-hidden">
					<div className="absolute -top-1/2 -left-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
					<div className="absolute -bottom-1/2 -right-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
					<div className="absolute top-1/4 right-1/4 w-64 h-64 bg-teal-500/5 rounded-full blur-2xl animate-bounce delay-500"></div>
					<div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl animate-pulse delay-2000"></div>
				</div>

				{/* Modern grid pattern overlay */}
				<div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:60px_60px]"></div>

			<div className="relative z-10 font-sans flex flex-col items-center justify-center min-h-screen p-4">
				{!pdfFile && !isLoading && (
					<main className="flex flex-col gap-8 p-8 items-center max-w-4xl w-full">
						{/* Header Section */}
						<div className="text-center space-y-4 mb-8">
							<div className="inline-flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/20 rounded-3xl px-8 py-4 mb-6 shadow-lg">
								<div className="w-10 h-10 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
									<svg
										className="w-6 h-6 text-white"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24">
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2.5}
											d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
										/>
									</svg>
								</div>
								<div className="text-center">
									<div className="text-white/90 text-sm font-semibold">Light Novel Viewer</div>
									<div className="text-white/50 text-xs">Advanced PDF Reader</div>
								</div>
							</div>

							<h1 className="text-6xl md:text-8xl font-black bg-gradient-to-r from-white via-cyan-100 to-blue-200 bg-clip-text text-transparent leading-tight mb-6">
								Read
								<span className="block text-4xl md:text-5xl font-light text-white/80">without spoilers</span>
							</h1>

							<p className="text-white/70 text-xl max-w-lg mx-auto leading-relaxed font-light">
								Experience your favorite light novels with advanced spoiler protection,
								progress tracking, and immersive reading features
							</p>
						</div>

						{/* Upload Section */}
						<div className="relative group mt-8">
							<div className="absolute -inset-2 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600 rounded-3xl blur-lg opacity-20 group-hover:opacity-40 transition-all duration-700 animate-pulse"></div>

							<label className="relative flex flex-col items-center justify-center w-96 h-56 bg-white/5 backdrop-blur-lg border border-white/20 rounded-3xl cursor-pointer hover:bg-white/10 hover:border-white/30 transition-all duration-500 group-hover:scale-105 shadow-2xl">
								<div className="flex flex-col items-center justify-center pt-6 pb-6">
									<div className="relative mb-6">
										<div className="w-20 h-20 bg-gradient-to-r from-cyan-400 to-blue-600 rounded-2xl flex items-center justify-center transform transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-xl">
											<svg
												className="w-10 h-10 text-white"
												fill="none"
												stroke="currentColor"
												viewBox="0 0 24 24">
												<path
													strokeLinecap="round"
													strokeLinejoin="round"
													strokeWidth={2.5}
													d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
												/>
											</svg>
										</div>
										{/* Floating elements */}
										<div className="absolute -top-1 -right-1 w-4 h-4 bg-cyan-300 rounded-full animate-bounce delay-300"></div>
										<div className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-400 rounded-full animate-bounce delay-500"></div>
									</div>
									<div className="text-center space-y-2">
										<p className="text-xl font-bold text-white">
											Drop your PDF here
										</p>
										<p className="text-sm text-white/60">
											or click to browse files
										</p>
										<div className="flex items-center gap-2 text-xs text-white/50 mt-3">
											<div className="flex items-center gap-1">
												<svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
													<path d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4z" />
												</svg>
												PDF files
											</div>
											<span>•</span>
											<span>Spoiler protection</span>
											<span>•</span>
											<span>Progress tracking</span>
										</div>
									</div>
								</div>
								<input
									type="file"
									accept=".pdf"
									onChange={onFileChange}
									className="hidden"
								/>

								{/* Modern glow effect */}
								<div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500">
									<div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10"></div>
								</div>
							</label>
						</div>

						{/* Recent Files */}
						{recentFiles.length > 0 && (
							<div className="w-full max-w-4xl mt-12">
								<h3 className="text-2xl font-bold text-white/90 mb-6 text-center">Recent Files</h3>
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
									{recentFiles.slice(0, 6).map((file) => (
										<div
											key={file.id}
											className="group cursor-pointer bg-white/5 hover:bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-4 transition-all duration-300 hover:scale-105 hover:border-white/30"
											onClick={() => {
												// For now, just show a message - in a real app you'd need to re-load the file
												alert('Recent file loading not implemented - please re-upload the file');
											}}
										>
											<div className="flex items-center gap-3 mb-3">
												<div className="w-10 h-10 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
													<svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
														<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
													</svg>
												</div>
												<div className="flex-1 min-w-0">
													<h4 className="text-white font-semibold text-sm truncate group-hover:text-cyan-200 transition-colors">
														{file.name}
													</h4>
													<p className="text-white/50 text-xs">
														{(file.size / 1024 / 1024).toFixed(1)} MB
													</p>
												</div>
											</div>
											<div className="text-white/40 text-xs">
												{new Date(file.ts).toLocaleDateString()} at {new Date(file.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
											</div>
											<div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
												<div className="h-px bg-gradient-to-r from-cyan-400/50 to-blue-500/50"></div>
												<div className="text-xs text-cyan-300/70 mt-2">Click to load</div>
											</div>
										</div>
									))}
								</div>
							</div>
						)}
					</main>
				)}

				{isLoading && (
					<div className="flex flex-col items-center justify-center p-12">
						<div className="relative mb-6">
							<div className="w-20 h-20 border-4 border-cyan-200/30 border-t-cyan-400 rounded-full animate-spin"></div>
							<div className="absolute inset-0 flex items-center justify-center">
								<div className="w-10 h-10 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full animate-pulse"></div>
							</div>
						</div>
						<div className="text-white/80 text-lg font-medium">Loading your document...</div>
						<div className="text-white/50 text-sm mt-2">Preparing spoiler protection</div>
					</div>
				)}

				{/* PDF Viewer Section */}
				{pdfFile && (
					<div className="w-full max-w-7xl">
						<div className="bg-white/5 backdrop-blur-lg border border-white/20 rounded-3xl p-6 shadow-2xl">
							<div className="flex items-center justify-between mb-6">
								<div className="flex items-center gap-3">
									<div className="flex gap-2">
										<div className="w-3 h-3 bg-red-400 rounded-full shadow-lg"></div>
										<div className="w-3 h-3 bg-yellow-400 rounded-full shadow-lg"></div>
										<div className="w-3 h-3 bg-green-400 rounded-full shadow-lg"></div>
									</div>
									<div className="text-white/70 text-sm font-medium">
										{fileMeta?.name || 'Reading Mode'}
									</div>
								</div>
								<button 
									onClick={closePdf}
									className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl text-red-300 hover:text-red-200 transition-all duration-300 text-sm font-medium"
								>
									<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
									</svg>
									Close PDF
								</button>
							</div>

							<div className="bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
								<PdfViewer file={pdfFile} fileName={fileMeta?.name} fileId={fileMeta ? `${fileMeta.name}|${fileMeta.size}` : undefined} onClose={closePdf} />
							</div>
						</div>
					</div>
				)}
			</div>

			<style jsx>{`
				@keyframes gradient-x {
					0%,
					100% {
						background-size: 200% 200%;
						background-position: left center;
					}
					50% {
						background-size: 200% 200%;
						background-position: right center;
					}
				}
				.animate-gradient-x {
					animation: gradient-x 3s ease infinite;
				}
			`}</style>
		</div>
	);
}
