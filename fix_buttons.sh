for file in pages/Students.tsx pages/Instructors.tsx pages/Academics.tsx pages/Courses.tsx pages/Exams.tsx pages/Attendance.tsx; do
  sed -i 's/className="flex items-center gap-2 px-6 py-2.5/className="flex items-center justify-center sm:justify-start gap-2 px-6 py-2.5/g' "$file"
done
