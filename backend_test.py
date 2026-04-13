#!/usr/bin/env python3
import requests
import sys
import json
from datetime import datetime, timedelta

class SchoolManagementAPITester:
    def __init__(self, base_url="https://student-portal-726.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_ids = {
            'students': [],
            'teachers': [],
            'classes': [],
            'grades': [],
            'fees': [],
            'announcements': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test login with admin credentials
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@school.com", "password": "admin123"}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            print(f"   Token received: {self.token[:20]}...")
            
            # Test get current user
            self.run_test("Get Current User", "GET", "auth/me", 200)
            
            return True
        return False

    def test_students(self):
        """Test student management endpoints"""
        print("\n" + "="*50)
        print("TESTING STUDENT MANAGEMENT")
        print("="*50)
        
        # Get students (should be empty initially)
        self.run_test("Get Students", "GET", "students", 200)
        
        # Create a student
        student_data = {
            "name": "John Doe",
            "email": "john.doe@student.com",
            "parent_name": "Jane Doe",
            "parent_phone": "+1234567890",
            "phone": "+1234567891",
            "address": "123 Main St",
            "date_of_birth": "2005-01-15",
            "gender": "male"
        }
        
        success, response = self.run_test(
            "Create Student",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if success and 'id' in response:
            student_id = response['id']
            self.created_ids['students'].append(student_id)
            
            # Get specific student
            self.run_test(f"Get Student {student_id}", "GET", f"students/{student_id}", 200)
            
            # Update student
            update_data = {"phone": "+1234567892"}
            self.run_test(
                f"Update Student {student_id}",
                "PUT",
                f"students/{student_id}",
                200,
                data=update_data
            )

    def test_teachers(self):
        """Test teacher management endpoints"""
        print("\n" + "="*50)
        print("TESTING TEACHER MANAGEMENT")
        print("="*50)
        
        # Get teachers
        self.run_test("Get Teachers", "GET", "teachers", 200)
        
        # Create a teacher
        teacher_data = {
            "name": "Dr. Smith",
            "email": "dr.smith@school.com",
            "subjects": ["Mathematics", "Physics"],
            "phone": "+1234567893",
            "qualification": "PhD in Mathematics",
            "address": "456 Oak St"
        }
        
        success, response = self.run_test(
            "Create Teacher",
            "POST",
            "teachers",
            200,
            data=teacher_data
        )
        
        if success and 'id' in response:
            teacher_id = response['id']
            self.created_ids['teachers'].append(teacher_id)
            
            # Update teacher
            update_data = {"phone": "+1234567894"}
            self.run_test(
                f"Update Teacher {teacher_id}",
                "PUT",
                f"teachers/{teacher_id}",
                200,
                data=update_data
            )

    def test_classes(self):
        """Test class management endpoints"""
        print("\n" + "="*50)
        print("TESTING CLASS MANAGEMENT")
        print("="*50)
        
        # Get classes
        self.run_test("Get Classes", "GET", "classes", 200)
        
        # Create a class
        class_data = {
            "name": "Grade 10A",
            "grade": "10",
            "section": "A",
            "subjects": ["Mathematics", "Physics", "Chemistry"],
            "room": "Room 101",
            "capacity": 30
        }
        
        success, response = self.run_test(
            "Create Class",
            "POST",
            "classes",
            200,
            data=class_data
        )
        
        if success and 'id' in response:
            class_id = response['id']
            self.created_ids['classes'].append(class_id)
            
            # Update class
            update_data = {"capacity": 35}
            self.run_test(
                f"Update Class {class_id}",
                "PUT",
                f"classes/{class_id}",
                200,
                data=update_data
            )

    def test_attendance(self):
        """Test attendance endpoints"""
        print("\n" + "="*50)
        print("TESTING ATTENDANCE")
        print("="*50)
        
        if not self.created_ids['students'] or not self.created_ids['classes']:
            print("⚠️  Skipping attendance tests - no students or classes created")
            return
        
        # Mark attendance
        attendance_data = {
            "class_id": self.created_ids['classes'][0],
            "date": datetime.now().strftime("%Y-%m-%d"),
            "records": [
                {
                    "student_id": self.created_ids['students'][0],
                    "status": "present"
                }
            ]
        }
        
        self.run_test(
            "Mark Attendance",
            "POST",
            "attendance",
            200,
            data=attendance_data
        )
        
        # Get attendance
        self.run_test(
            "Get Attendance",
            "GET",
            "attendance",
            200,
            params={"class_id": self.created_ids['classes'][0]}
        )
        
        # Get attendance summary
        self.run_test(
            "Get Attendance Summary",
            "GET",
            "attendance/summary",
            200,
            params={"class_id": self.created_ids['classes'][0]}
        )

    def test_grades(self):
        """Test grade management endpoints"""
        print("\n" + "="*50)
        print("TESTING GRADE MANAGEMENT")
        print("="*50)
        
        if not self.created_ids['students'] or not self.created_ids['classes']:
            print("⚠️  Skipping grade tests - no students or classes created")
            return
        
        # Create a grade
        grade_data = {
            "student_id": self.created_ids['students'][0],
            "class_id": self.created_ids['classes'][0],
            "subject": "Mathematics",
            "exam_type": "midterm",
            "marks": 85,
            "total_marks": 100,
            "remarks": "Good performance"
        }
        
        success, response = self.run_test(
            "Create Grade",
            "POST",
            "grades",
            200,
            data=grade_data
        )
        
        if success and 'id' in response:
            grade_id = response['id']
            self.created_ids['grades'].append(grade_id)
            
            # Get grades
            self.run_test(
                "Get Grades",
                "GET",
                "grades",
                200,
                params={"student_id": self.created_ids['students'][0]}
            )
            
            # Update grade
            update_data = {"marks": 90, "remarks": "Excellent performance"}
            self.run_test(
                f"Update Grade {grade_id}",
                "PUT",
                f"grades/{grade_id}",
                200,
                data=update_data
            )

    def test_fees(self):
        """Test fee management endpoints"""
        print("\n" + "="*50)
        print("TESTING FEE MANAGEMENT")
        print("="*50)
        
        if not self.created_ids['students']:
            print("⚠️  Skipping fee tests - no students created")
            return
        
        # Create a fee
        fee_data = {
            "student_id": self.created_ids['students'][0],
            "fee_type": "tuition",
            "amount": 1000.0,
            "due_date": (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
            "description": "Monthly tuition fee"
        }
        
        success, response = self.run_test(
            "Create Fee",
            "POST",
            "fees",
            200,
            data=fee_data
        )
        
        if success and 'id' in response:
            fee_id = response['id']
            self.created_ids['fees'].append(fee_id)
            
            # Get fees
            self.run_test(
                "Get Fees",
                "GET",
                "fees",
                200,
                params={"student_id": self.created_ids['students'][0]}
            )
            
            # Pay fee
            payment_data = {
                "amount_paid": 500.0,
                "payment_method": "cash"
            }
            self.run_test(
                f"Pay Fee {fee_id}",
                "POST",
                f"fees/{fee_id}/pay",
                200,
                data=payment_data
            )

    def test_announcements(self):
        """Test announcement endpoints"""
        print("\n" + "="*50)
        print("TESTING ANNOUNCEMENTS")
        print("="*50)
        
        # Create an announcement
        announcement_data = {
            "title": "School Holiday Notice",
            "content": "School will be closed on Friday for maintenance.",
            "target": "all",
            "priority": "high"
        }
        
        success, response = self.run_test(
            "Create Announcement",
            "POST",
            "announcements",
            200,
            data=announcement_data
        )
        
        if success and 'id' in response:
            announcement_id = response['id']
            self.created_ids['announcements'].append(announcement_id)
        
        # Get announcements
        self.run_test("Get Announcements", "GET", "announcements", 200)

    def test_dashboard(self):
        """Test dashboard stats endpoint"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD")
        print("="*50)
        
        success, response = self.run_test("Get Dashboard Stats", "GET", "dashboard/stats", 200)
        
        if success:
            print(f"   Dashboard stats: {json.dumps(response, indent=2)}")

    def cleanup(self):
        """Clean up created test data"""
        print("\n" + "="*50)
        print("CLEANING UP TEST DATA")
        print("="*50)
        
        # Delete in reverse order to handle dependencies
        for announcement_id in self.created_ids['announcements']:
            self.run_test(f"Delete Announcement {announcement_id}", "DELETE", f"announcements/{announcement_id}", 200)
        
        for fee_id in self.created_ids['fees']:
            self.run_test(f"Delete Fee {fee_id}", "DELETE", f"fees/{fee_id}", 200)
        
        for grade_id in self.created_ids['grades']:
            self.run_test(f"Delete Grade {grade_id}", "DELETE", f"grades/{grade_id}", 200)
        
        for class_id in self.created_ids['classes']:
            self.run_test(f"Delete Class {class_id}", "DELETE", f"classes/{class_id}", 200)
        
        for teacher_id in self.created_ids['teachers']:
            self.run_test(f"Delete Teacher {teacher_id}", "DELETE", f"teachers/{teacher_id}", 200)
        
        for student_id in self.created_ids['students']:
            self.run_test(f"Delete Student {student_id}", "DELETE", f"students/{student_id}", 200)

def main():
    print("🏫 School Management System API Testing")
    print("=" * 60)
    
    tester = SchoolManagementAPITester()
    
    try:
        # Test authentication first
        if not tester.test_auth():
            print("❌ Authentication failed, stopping tests")
            return 1
        
        # Test all modules
        tester.test_students()
        tester.test_teachers()
        tester.test_classes()
        tester.test_attendance()
        tester.test_grades()
        tester.test_fees()
        tester.test_announcements()
        tester.test_dashboard()
        
        # Clean up
        tester.cleanup()
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL RESULTS")
        print("="*60)
        print(f"📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
        success_rate = (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0
        print(f"📈 Success rate: {success_rate:.1f}%")
        
        if success_rate >= 90:
            print("🎉 Excellent! Backend APIs are working well.")
            return 0
        elif success_rate >= 70:
            print("⚠️  Good, but some issues found. Check failed tests.")
            return 1
        else:
            print("❌ Multiple issues found. Backend needs attention.")
            return 1
            
    except Exception as e:
        print(f"💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())