for file in pages/Students.tsx pages/Instructors.tsx pages/Academics.tsx pages/Courses.tsx pages/Exams.tsx pages/Attendance.tsx; do
  sed -i 's/className="flex flex-wrap items-center gap-3 w-full xl:w-auto"/className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4 w-full xl:w-auto"/g' "$file"
  sed -i 's/className="flex bg-gray-50 dark:bg-slate-900\/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-inner"/className="flex flex-col sm:flex-row items-stretch sm:items-center bg-gray-50 dark:bg-slate-900\/50 p-1.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-inner w-full sm:w-auto"/g' "$file"
  sed -i 's/className="w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"/className="hidden sm:block w-px h-8 bg-gray-200 dark:bg-slate-700 mx-1"><\/div><div className="sm:hidden h-px w-full bg-gray-200 dark:bg-slate-700 my-1"/g' "$file"
done
