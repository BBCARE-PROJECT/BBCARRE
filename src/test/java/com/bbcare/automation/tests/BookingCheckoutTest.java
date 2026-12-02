package com.bbcare.automation.tests;

import com.bbcare.automation.base.BaseTest;
import com.bbcare.automation.pages.BookingPage;
import com.bbcare.automation.pages.CartPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvFileSource;

import static org.junit.jupiter.api.Assertions.*;

/**
 * [MODULE M5: KIỂM THỬ ĐẶT CA Y TÁ TRỌN VẸN 5 BƯỚC (BOOKING WIZARD) & ĐẶT MUA THIẾT BỊ Y TẾ (CHECKOUT)]
 * Tự động đăng nhập tài khoản khách hàng (khachhang@gmail.com) trước khi thực hiện Đặt ca / Đặt hàng.
 * Chạy thử lệnh: mvn test -Dtest=BookingCheckoutTest
 */
@DisplayName("M5 - Kiểm thử Đặt ca Y tá 5 bước (Booking) & Thanh toán Thiết bị Y tế (Checkout)")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class BookingCheckoutTest extends BaseTest {

    @Order(1)
    @ParameterizedTest(name = "{0}: skill={1}, nurse={6}, pay={7} -> expected={8}")
    @CsvFileSource(resources = "/testdata/nurse_booking_data.csv", numLinesToSkip = 1, encoding = "UTF-8")
    void testNurseBookingWizardDataDriven(String tcId, String skillKey, String patientName,
                                          String age, String medicalNote,
                                          String shiftKey, String nurseId, String paymentMethod,
                                          String expectedResult, String expectedMessage) {
        // Bước 0: Đăng nhập tài khoản khách hàng trước rồi bấm vào mục ĐẶT CA Y TÁ
        BookingPage bookingPage = new BookingPage(driver).openBookingWizard(BASE_URL);

        // Bước 1: Chọn dịch vụ y tế (nếu có) và điền thông tin người bệnh -> Bấm Tiếp tục
        bookingPage.selectServiceSkill(skillKey)
                   .fillStep1PatientInfo(patientName, age, medicalNote)
                   .clickNextStep();

        switch (expectedResult) {
            case "SUCCESS" -> {
                // Bước 2: Chọn khung giờ chăm sóc & Chọn ngày trống trên Sổ lịch -> Sang Bước 3
                // Bước 3: Chọn Điều dưỡng phụ trách -> Sang Bước 4
                // Bước 4: Gửi tin nhắn chat, mở tab /nurse bấm "Gửi & Chốt ca" xác nhận thật -> Quay lại sang Bước 5
                // Bước 5: Chọn hình thức thanh toán (VIETQR / COD) & Xác nhận hoàn tất!
                bookingPage.completeStep2TimeAndDate(shiftKey)
                           .completeStep3SelectNurse(nurseId)
                           .completeStep4ChatAndNurseApproval(BASE_URL, nurseId)
                           .completeStep5Payment(paymentMethod);

                assertTrue(bookingPage.isStep5Completed(),
                        tcId + " phải hoàn tất tới Bước 5 (Đặt Ca Thành Công)");
                assertEquals(expectedMessage, bookingPage.getSuccessTitleText(),
                        tcId + " tiêu đề Bước 5 phải hiển thị Đặt Ca Thành Công!");
                assertTrue(bookingPage.getBookingCodeText().startsWith("#"),
                        tcId + " phải sinh mã đơn đặt ca hợp lệ (#BK-...)");
            }
            case "FAIL" -> {
                assertTrue(bookingPage.isWizardErrorDisplayed(),
                        tcId + " không chọn dịch vụ y tế phải hiển thị thông báo lỗi tại Bước 1");
                assertTrue(bookingPage.getWizardErrorMessage().contains(expectedMessage),
                        tcId + " nội dung thông báo lỗi không khớp: " + bookingPage.getWizardErrorMessage());
            }
            default -> fail("expectedResult không hợp lệ trong CSV: " + expectedResult);
        }
    }

    @Order(2)
    @ParameterizedTest(name = "{0}: receiver={1}, phone={2} -> expected={4}")
    @CsvFileSource(resources = "/testdata/booking_checkout_data.csv", numLinesToSkip = 1, encoding = "UTF-8")
    void testCheckoutAndBookingDataDriven(String tcId, String receiverName, String phone,
                                          String address, String expectedResult, String expectedMessage) {
        // 1. Đăng nhập tài khoản khách hàng trước rồi mở Cửa hàng Y tế
        CartPage cartPage = new CartPage(driver).openStoreAfterLogin(BASE_URL);
        // 2. Thêm 1 sản phẩm vào giỏ (p_cpap_bipap có sẵn trong SQL Server)
        cartPage.addProductByType("p_cpap_bipap", "buy", 1);
        // 3. Mở giỏ hàng và bấm nút Đặt Hàng Ngay để mở Modal Checkout
        cartPage.openCartTab().openCheckoutModal();
        // 4. Điền thông tin người nhận từ CSV và bấm Xác nhận đặt hàng
        cartPage.submitCheckoutForm(receiverName, phone, address);

        switch (expectedResult) {
            case "SUCCESS" -> {
                assertTrue(cartPage.isToastDisplayed(), tcId + " đặt hàng thành công phải hiển thị thông báo Toast");
                assertTrue(cartPage.getToastMessage().contains("THÀNH CÔNG"),
                        tcId + " nội dung thông báo phải chứa chữ THÀNH CÔNG");
            }
            case "FAIL" -> {
                assertTrue(cartPage.isCheckoutErrorDisplayed(),
                        tcId + " dữ liệu không hợp lệ phải bị chặn và hiển thị thông báo lỗi trên Modal Checkout");
                assertEquals(expectedMessage, cartPage.getCheckoutErrorMessage(), tcId);
            }
            default -> fail("expectedResult không hợp lệ trong CSV: " + expectedResult);
        }
    }
}
