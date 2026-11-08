for file in pages/Students.tsx pages/Instructors.tsx pages/Academics.tsx pages/Courses.tsx pages/Exams.tsx pages/Attendance.tsx; do
  sed -i 's/flex flex-col xl:flex-row justify-between items-center gap-6/flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6/g' "$file"
done
